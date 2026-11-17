from fastapi import FastAPI

app = FastAPI(title="UoM Lost & Found")

@app.get("/")
def root():
    return {"message": "Welcome to UoM Lost & Found"}