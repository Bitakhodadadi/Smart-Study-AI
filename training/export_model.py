"""Export fitted preprocessing and regression weights; no retraining."""
from pathlib import Path
import json,sys,joblib,pandas as pd
src=Path(sys.argv[1]); dest=Path(sys.argv[2])
pipeline=joblib.load(src/'models/model.pkl')
reg=pipeline.named_steps['model']; prep=pipeline.named_steps['preprocessor']
num=prep.named_transformers_['num']; cat=prep.named_transformers_['cat']
num_cols=prep.transformers_[0][2]; cat_cols=prep.transformers_[1][2]
scaler=num.named_steps['scaler']; imp=num.named_steps['imputer']; encoder=cat.named_steps['onehot']; cim=cat.named_steps['imputer']
obj={'intercept':float(reg.intercept_),'numeric':[], 'categorical':[]}
for i,name in enumerate(num_cols):
 obj['numeric'].append(dict(name=name,mean=float(scaler.mean_[i]),scale=float(scaler.scale_[i]),default=float(imp.statistics_[i]),weight=float(reg.coef_[i])))
offset=len(num_cols)
for i,name in enumerate(cat_cols):
 cats=encoder.categories_[i].tolist()
 obj['categorical'].append(dict(name=name,default=str(cim.statistics_[i]),weights={str(k):float(v) for k,v in zip(cats,reg.coef_[offset:offset+len(cats)])}))
 offset+=len(cats)
dest.write_text('const SMART_MODEL = '+json.dumps(obj,ensure_ascii=False)+';\nif(typeof module!=="undefined") module.exports=SMART_MODEL;\n',encoding='utf-8')
df=pd.read_csv(src/'data/StudentPerformanceFactors.csv').drop(columns=['Exam_Score']).sample(24,random_state=42)
tests=[{'input':{k:(None if pd.isna(v) else v) for k,v in row.items()},'expected':float(p)} for row,p in zip(df.to_dict('records'),pipeline.predict(df))]
(dest.parent/'model-tests.json').write_text(json.dumps(tests),encoding='utf-8')
print(obj)
