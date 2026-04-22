from flask import Flask, request, jsonify
from flask_cors import CORS

from recommender import get_recommendations, get_similar_users
import data_manager

app = Flask(__name__)
CORS(app)

@app.route('/feed', methods=['GET'])
def feed():
    user_id = request.args.get('user_id', 'u1')
    try:
        recommendations = get_recommendations(user_id)
        return jsonify({"status": "success", "data": recommendations}), 200
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/like', methods=['POST'])
def like_post():
    data = request.json
    user_id = data.get('user_id')
    post_id = data.get('post_id')
    
    if not user_id or not post_id:
        return jsonify({"status": "error", "message": "Missing user_id or post_id"}), 400
        
    updated = data_manager.toggle_like(user_id, post_id)
    if updated:
        return jsonify({"status": "success", "message": "Like toggled"}), 200
    else:
        return jsonify({"status": "error", "message": "User not found"}), 404

@app.route('/suggested-users', methods=['GET'])
def suggested_users():
    user_id = request.args.get('user_id', 'u1')
    try:
        users = get_similar_users(user_id)
        return jsonify({"status": "success", "data": users}), 200
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/users', methods=['GET'])
def get_users():
    users = data_manager.load_users()
    # Mask liked_posts for the dropdown
    users_basic = [{"id": u["id"], "name": u["name"], "interests": u["interests"]} for u in users]
    return jsonify({"status": "success", "data": users_basic}), 200

@app.route('/update-interests', methods=['POST'])
def update_interests():
    data = request.json
    user_id = data.get('user_id')
    interests = data.get('interests')
    
    if not user_id or interests is None:
        return jsonify({"status": "error", "message": "Missing user_id or interests"}), 400
        
    updated = data_manager.update_user_interests(user_id, interests)
    if updated:
        return jsonify({"status": "success", "message": "Interests updated"}), 200
    else:
        return jsonify({"status": "error", "message": "User not found"}), 404

if __name__ == '__main__':
    app.run(debug=True, port=5001)
