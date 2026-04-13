# InterviewBot(CSE)

AI interview practice platform with:
- Flask backend
- React + Vite frontend
- Coding interview experience
- Resume upload and analytics

## Deployment

### Recommended free deployment

Use **Vercel** for the frontend and **Railway** for the backend.

### Frontend on Vercel

1. Create a Vercel account at https://vercel.com.
2. Import the repository from GitHub.
3. In the Vercel project settings, set the root directory to `frontend`.
4. Set the build settings:
   - Framework preset: `Vite`
   - Build command: `npm run build`
   - Output directory: `dist`
5. Deploy.

### Backend on Railway

1. Create a Railway account at https://railway.app.
2. Create a new project and choose "Deploy from GitHub".
3. Connect the repository and pick the `backend` folder.
4. Set the environment variables if needed (for production use):
   - `SECRET_KEY`
   - `JWT_SECRET_KEY`
   - `OPENAI_API_KEY` (optional)
   - `DATABASE_URL` (if not using SQLite)
   - `CORS_ORIGINS` (e.g. `https://your-frontend-url.vercel.app`)
5. Railway will detect Python and install dependencies from `backend/requirements.txt`.

### Render alternative

If you prefer a single provider, use **Render**:

- Backend: create a **Web Service** with root directory `backend`
- Start command: `gunicorn app:app`
- Frontend: create a **Static Site** with root directory `frontend`
- Build command: `npm run build`
- Publish directory: `dist`
- Set `VITE_API_URL` in Vercel to your Render backend URL plus `/api`

If you choose Render, keep the backend environment variables the same as Railway.

### Notes

- The backend currently uses SQLite by default, which is okay for demos but not ideal for production.
- For a more reliable backend, use a managed PostgreSQL database and set `DATABASE_URL`.
- The frontend calls `http://localhost:5000/api` locally. In production, you may need to update frontend API URLs or use environment variables.

## Local development

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```
