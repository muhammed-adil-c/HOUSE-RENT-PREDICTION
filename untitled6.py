# -*- coding: utf-8 -*-
"""House Rent Prediction Model

Improved with categorical encoding, outlier removal, and RandomForestRegressor.
"""

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn import metrics
import joblib

# Load the dataset
df = pd.read_csv('House_Rent_Dataset.csv')

# --- Preprocessing ---

# Filter Outliers: Removing top 1% (Rent > 300,000) for more stable results
df = df[df['Rent'] <= 300000]

# Features to use
# Numeric: BHK, Size, Bathroom
# Categorical: City, Area Type, Furnishing Status, Tenant Preferred

# Select categorical columns and apply One-Hot Encoding
categorical_cols = ['City', 'Area Type', 'Furnishing Status', 'Tenant Preferred']
df_final = pd.get_dummies(df, columns=categorical_cols, drop_first=True)

# Select features (X) and target (Y)
# Drop non-numeric and irrelevant columns like 'Posted On', 'Floor', 'Area Locality', 'Point of Contact'
X = df_final.drop(['Rent', 'Posted On', 'Floor', 'Area Locality', 'Point of Contact'], axis=1)
Y = df_final['Rent']

# --- Training ---

X_train, X_test, Y_train, Y_test = train_test_split(X, Y, test_size=0.2, random_state=2)

# RandomForestRegressor handles non-linearity and tabular data very well
regressor = RandomForestRegressor(n_estimators=100, random_state=42)
regressor.fit(X_train, Y_train)

# --- Evaluation ---

# Predictions on Training Data
training_data_prediction = regressor.predict(X_train)
r2_train = metrics.r2_score(Y_train, training_data_prediction)
print('Training R-squared value:', r2_train)

# Predictions on Test Data
test_data_prediction = regressor.predict(X_test)
r2_test = metrics.r2_score(Y_test, test_data_prediction)
print('Test R-squared value:', r2_test)

# --- Final Check ---
if r2_test >= 0.70:
    print("\nSUCCESS: R-squared value is above 0.70!")
    # Save the model and feature names for the UI
    joblib.dump(regressor, 'house_rent_model.pkl')
    joblib.dump(X.columns.tolist(), 'feature_names.pkl')
    print("Model and features saved successfully!")
else:
    print("\nWARNING: R-squared value is still below 0.70. Consider further tuning.")