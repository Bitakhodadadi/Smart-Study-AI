import joblib
import pandas as pd

model = joblib.load("models/model.pkl")

# نمونه: یک ردیف از دیتاست برای نمایش نحوه پیش‌بینی
sample = pd.read_csv("data/StudentPerformanceFactors.csv").drop(columns=["Exam_Score"]).iloc[[0]]
predicted_score = model.predict(sample)[0]
print(f"Predicted Exam_Score: {predicted_score:.2f}")
