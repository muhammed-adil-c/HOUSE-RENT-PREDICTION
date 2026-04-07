from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from flask_cors import CORS
import pandas as pd
import numpy as np
import secrets
import os
import json
import joblib

app = Flask(__name__)
app.secret_key = secrets.token_hex(16)
CORS(app)

# Persistent User Storage
USERS_FILE = os.path.join(os.path.dirname(__file__), 'users.json')

# Load the model and feature names
model = joblib.load('house_rent_model.pkl')
feature_names = joblib.load('feature_names.pkl')

def get_hotels_by_city(city):
    try:
        hotels_path = os.path.join(os.path.dirname(__file__), 'hotels.json')
        if os.path.exists(hotels_path):
            with open(hotels_path, 'r') as f:
                hotels = json.load(f)
                return [h for h in hotels if h['city'].lower() == city.lower()]
    except Exception as e:
        print(f"Error loading hotels: {e}")
    return []

def load_users():
    if not os.path.exists(USERS_FILE):
        with open(USERS_FILE, 'w') as f:
            json.dump({"admin": "quantum2026"}, f)
    try:
        with open(USERS_FILE, 'r') as f:
            return json.load(f)
    except:
        return {"admin": "quantum2026"}

def save_users(users):
    with open(USERS_FILE, 'w') as f:
        json.dump(users, f, indent=4)

@app.route('/')
@app.route('/index.html')
@app.route('/about')
@app.route('/contact')
@app.route('/predict')
@app.route('/login-portal')
def home():
    return render_template('index.html')

@app.route('/api/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'success': False, 'error': 'Missing Credentials'}), 400
    
    users = load_users()
    if username in users:
        return jsonify({'success': False, 'error': 'Commander Identity Already Exists'}), 409
    
    users[username] = password
    save_users(users)
    return jsonify({'success': True, 'message': 'Identity Decrypted and Secured'})

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    users = load_users()
    if users.get(username) == password:
        session['user_id'] = username
        return jsonify({'success': True})
    return jsonify({'success': False, 'error': 'Access Denied: Invalid Credentials'}), 401

@app.route('/api/logout')
def logout():
    session.pop('user_id', None)
    return jsonify({'success': True})

@app.route('/api/session')
def check_session():
    if 'user_id' in session:
        return jsonify({'logged_in': True, 'user': session['user_id']})
    return jsonify({'logged_in': False})

@app.route('/predict', methods=['POST'])
def predict():
    if 'user_id' not in session:
        return jsonify({'success': False, 'error': 'Unauthorized: Access Restricted'}), 403
    try:
        data = request.json
        city = data.get('city', '')
        
        # Prepare the input data
        input_data = {
            'BHK': int(data['bhk']),
            'Size': int(data['size']),
            'Bathroom': int(data['bathroom'])
        }
        
        # Mapping for categorical features
        # Note: training used drop_first=True, so base categories are omitted
        categorical_features = {
            'City': city,
            'Area Type': data['area_type'],
            'Furnishing Status': data['furnishing_status'],
            'Tenant Preferred': data['tenant_preferred']
        }
        
        # Create a DataFrame for the input
        df_input = pd.DataFrame([input_data])
        
        # Add categorical features using dummy encoding logic
        for col, val in categorical_features.items():
            for feature in feature_names:
                if feature.startswith(f"{col}_"):
                    df_input[feature] = 1 if feature == f"{col}_{val}" else 0
        
        # Ensure all features from training are present and in the correct order
        # Missing features (because they were '0') should be added
        for col in feature_names:
            if col not in df_input.columns:
                df_input[col] = 0
        
        # Reorder to match training
        df_input = df_input[feature_names]
        
        # Predict
        prediction = model.predict(df_input)[0]
        
        # Fetch hotels for the selected city
        hotels = get_hotels_by_city(city)
        
        return jsonify({
            'success': True,
            'prediction': round(float(prediction), 2),
            'hotels': hotels
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
