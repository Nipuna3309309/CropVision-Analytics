# How to Run CropVision Analytics Locally

This guide provides step-by-step instructions to set up and run the CropVision Analytics project on a new laptop. The project consists of a Python FastAPI backend and a React (Vite) frontend.

## Prerequisites

Before you begin, ensure you have the following installed on your system:
- **Python 3.8+** (for the backend)
- **Node.js (v16+) and npm** (for the frontend)

---

## 1. Setting up the Backend

The backend provides the API endpoints and connects to the Gemini AI for the chatbot feature.

1. Open a terminal and navigate to the `backend` folder:
   ```bash
   cd "backend"
   ```

2. (Optional but recommended) Create and activate a virtual environment:
   - **Windows:**
     ```bash
     python -m venv venv
     venv\Scripts\activate
     ```
   - **Mac/Linux:**
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. Install the required Python packages:
   ```bash
   pip install -r requirements.txt
   ```

4. Configure environment variables:
   - In the `backend` folder, create a file named `.env` if it doesn't already exist.
   - Add your Gemini API key to enable the AI chatbot (if you don't add a valid key, the chatbot will use a basic fallback mode):
     ```env
     GEMINI_API_KEY=your_actual_api_key_here
     ```

5. Start the backend server:
   ```bash
   python main.py
   ```
   *The backend should now be running at `http://localhost:8001`.*

---

## 2. Setting up the Frontend

The frontend is a React application built with Vite.

1. Open a **new, separate terminal window** and navigate to the `frontend` folder:
   ```bash
   cd "frontend"
   ```

2. Install the Node.js dependencies:
   ```bash
   npm install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```

---

## 3. Accessing the Application

Once both the backend and frontend servers are running:
- Open your web browser.
- Navigate to the URL provided by the Vite frontend terminal (usually **http://localhost:5173**).

You should now see the CropVision Analytics dashboard!
