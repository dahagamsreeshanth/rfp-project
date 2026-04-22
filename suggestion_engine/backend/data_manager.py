import os
import certifi
from pymongo import MongoClient

# Extract Mongo URI directly from Node.js .env
env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 'backend', '.env')
MONGO_URI = ""
if os.path.exists(env_path):
    with open(env_path, 'r') as f:
        for line in f:
            if line.startswith('MONGO_URI='):
                MONGO_URI = line.strip().split('=', 1)[1]
                break

client = MongoClient(MONGO_URI, tlsCAFile=certifi.where())
db = client['test'] # the default connection from mongoose is usually the default cluster DB or explicit, Mongoose uses the URI. Let's extract the dbname from URI.
# The URI in .env is mongodb+srv://24B81A0575:jinwoo@cluster0.xz5eckm.mongodb.net/content-suggestion
db_name = MONGO_URI.rsplit('/', 1)[-1].split('?')[0] if '/' in MONGO_URI else 'test'
db = client[db_name]

def load_posts():
    """Returns posts with id, content, tags"""
    posts_cursor = db.posts.find()
    posts = []
    for p in posts_cursor:
        posts.append({
            'id': str(p['_id']),
            'content': p.get('content', ''),
            'tags': p.get('tags', [])
        })
    return posts

def load_users():
    """Returns users with id, name, interests, and liked_posts array aggregated from Posts"""
    users_cursor = db.users.find()
    posts_cursor = db.posts.find()
    
    # Pre-calculate likes map
    user_likes = {}
    for p in posts_cursor:
        post_id = str(p['_id'])
        for user_id_obj in p.get('likedBy', []):
            uid = str(user_id_obj)
            if uid not in user_likes:
                user_likes[uid] = []
            user_likes[uid].append(post_id)

    users = []
    for u in users_cursor:
        uid = str(u['_id'])
        users.append({
            'id': uid,
            'name': u.get('name', ''),
            'handle': u.get('handle', ''),
            'interests': u.get('interests', []),
            'liked_posts': user_likes.get(uid, [])
        })
    return users
