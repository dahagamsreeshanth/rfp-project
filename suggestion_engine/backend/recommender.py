import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np
from data_manager import load_posts, load_users

def get_recommendations(user_id):
    posts = load_posts()
    users = load_users()
    
    # Create DataFrames
    posts_df = pd.DataFrame(posts)
    users_df = pd.DataFrame(users)
    
    if posts_df.empty:
        return []
    
    if users_df.empty:
        users_df = pd.DataFrame([{"id": user_id, "name": "Guest", "interests": [], "liked_posts": []}])

    
    # ----------------------------------------------------
    # 1. Content-Based Filtering
    # ----------------------------------------------------
    # Combine post content and tags into a single text block
    posts_df['combined_features'] = posts_df['content'] + " " + posts_df['tags'].apply(lambda x: " ".join(x))
    
    # Get current user
    user_rows = users_df[users_df['id'] == user_id]
    if user_rows.empty:
        # If user isn't found, default to an empty user profile so we still return generic recommendations
        user_interests_text = ""
        user_liked_posts = []
        user_vector_base = [user_interests_text]
        current_user = None
    else:
        current_user = user_rows.iloc[0]
        user_interests_text = " ".join(current_user.get('interests', []))
        user_liked_posts = current_user.get('liked_posts', [])
    
    # Vectorization
    tfidf = TfidfVectorizer(stop_words='english')
    # Fit on all posts + the user's interests text
    all_text = posts_df['combined_features'].tolist() + [user_interests_text]
    tfidf_matrix = tfidf.fit_transform(all_text)
    
    post_vectors = tfidf_matrix[:-1] # All except the last one row
    user_vector = tfidf_matrix[-1] # The last row is the user
    
    # Compute Cosine Similarity for content
    content_sim_scores = cosine_similarity(user_vector, post_vectors).flatten()
    posts_df['content_score'] = content_sim_scores
    
    # ----------------------------------------------------
    # 2. Collaborative Filtering (User-Based)
    # ----------------------------------------------------
    # Create user-post interaction matrix
    all_post_ids = posts_df['id'].tolist()
    interaction_matrix = pd.DataFrame(0, index=users_df['id'], columns=all_post_ids)
    
    for _, u in users_df.iterrows():
        for pid in u['liked_posts']:
            if pid in all_post_ids:
                interaction_matrix.at[u['id'], pid] = 1
                
    # Compute user-user similarity based on liked posts
    user_sim_matrix = cosine_similarity(interaction_matrix)
    user_sim_df = pd.DataFrame(user_sim_matrix, index=interaction_matrix.index, columns=interaction_matrix.index)
    
    # Get similar users to the current user
    similar_users = user_sim_df[user_id].sort_values(ascending=False).drop(user_id)
    
    collaborative_scores = {}
    for pid in all_post_ids:
        collaborative_scores[pid] = 0.0
        
    # Calculate collaborative score for each post based on similar users' likes
    # Weighted by the user-user similarity
    total_sim = 0
    # Let's consider top 3 similar users
    for sim_user_id, sim_score in similar_users.head(3).items():
        if sim_score > 0:
            total_sim += sim_score
            sim_user_likes = users_df[users_df['id'] == sim_user_id].iloc[0]['liked_posts']
            for pid in sim_user_likes:
                if pid in collaborative_scores:
                    collaborative_scores[pid] += sim_score
                    
    # Normalize collaborative scores
    if total_sim > 0:
        for pid in collaborative_scores:
            collaborative_scores[pid] /= total_sim
            
    posts_df['collab_score'] = posts_df['id'].map(collaborative_scores)
    
    # ----------------------------------------------------
    # 3. Hybrid Score
    # ----------------------------------------------------
    posts_df['final_score'] = 0.7 * posts_df['content_score'] + 0.3 * posts_df['collab_score']
    
    # Sort by final score
    ranked_posts = posts_df.sort_values(by='final_score', ascending=False)
    
    # Return as list of dicts, adding explainability
    recommendations = []
    
    
    
    for _, row in ranked_posts.iterrows():
        # Explanation string
        explanation = ""
        if row['final_score'] == 0:
            explanation = "Popular post."
        elif row['content_score'] > row['collab_score']:
            explanation = "Matches your declared interests."
        else:
            explanation = "Liked by users with similar taste."
            
        is_liked = row['id'] in user_liked_posts
            
        recommendations.append({
            "id": row['id'],
            "content": row['content'],
            "tags": row['tags'],
            "content_score": round(row['content_score'], 3),
            "collab_score": round(row['collab_score'], 3),
            "final_score": round(row['final_score'], 3),
            "explanation": explanation,
            "is_liked": is_liked
        })
        
    return recommendations

def get_similar_users(user_id):
    users = load_users()
    users_df = pd.DataFrame(users)
    
    if users_df.empty:
        return []
        
    all_post_ids = set()
    for u in users:
        all_post_ids.update(u['liked_posts'])
    all_post_ids = list(all_post_ids)
    
    interaction_matrix = pd.DataFrame(0, index=users_df['id'], columns=all_post_ids)
    for _, u in users_df.iterrows():
        for pid in u['liked_posts']:
            interaction_matrix.at[u['id'], pid] = 1
            
    if interaction_matrix.empty or user_id not in interaction_matrix.index:
        return []
        
    user_sim_matrix = cosine_similarity(interaction_matrix)
    user_sim_df = pd.DataFrame(user_sim_matrix, index=interaction_matrix.index, columns=interaction_matrix.index)
    
    similar_users = user_sim_df[user_id].sort_values(ascending=False).drop(user_id)
    
    result = []
    for sim_user_id, sim_score in similar_users.head(5).items():
        if sim_score > 0:
            sim_u = users_df[users_df['id'] == sim_user_id].iloc[0]
            result.append({
                "id": sim_user_id,
                "name": sim_u['name'],
                "handle": sim_u.get('handle', ''),
                "similarity_score": round(sim_score, 3),
                "shared_interests": list(set(sim_u['interests']))
            })
            
    return result
