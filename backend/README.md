# Fraud Shield Backend

FastAPI + Gemini API backend scaffold running on port `8000`.

## Setup & Run (Windows PowerShell 5.1)

From the `backend` directory (`E:\PMW-backend\backend`):

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Add your `GEMINI_API_KEY` to `backend\.env`, then start the server:

```powershell
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Verify the health endpoint:

```powershell
Invoke-RestMethod -Uri http://localhost:8000/health
```
