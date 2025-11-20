# 401(k) Contribution Manager

A full-stack web application for managing 401(k) retirement contributions with real-time projections — built for the **Human Interest Technical Take-Home Assignment**.

## 📌 Overview

This project implements a **single-page web application** where a user can:

* Select **contribution type** (percentage of salary vs fixed dollar amount)
* Adjust **contribution rate** using a slider or numeric input
* View **YTD contributions**, mock salary data, and employer match
* See **retirement projections** and how changing contributions affects future savings
* Persist updates to a backend server

Everything runs **locally**, no third-party services required.

---

## 🎯 Features

### ✔ Contribution Controls

* Toggle between percentage (%) and fixed dollar ($)
* Adjust via slider or numeric input

### ✔ Realistic Mock Data

* Mock salary
* Mock YTD contributions
* Stored settings using SQLite
* Contribution history

### ✔ Retirement Impact Projection

* Visual projection graph
* Employer match calculations
* “Saving +1% more” impact

### ✔ Fully Functional Backend

* Express.js API
* SQLite local database
* Persists user contribution settings

---

## 🧰 Prerequisites

This project requires **Node.js** (which includes npm).

### Install Node.js

Download the LTS version here:
[https://nodejs.org](https://nodejs.org)

After installation, verify:

```
node -v
npm -v
```

You should see version numbers for both.

> No Docker, no Postgres, no cloud setup needed.
> SQLite runs locally as a simple file (`401k.db`).

---

## 🚀 Quick Start (Fresh Machine)

These steps assume **only Node.js** is installed.

### 1️⃣ Clone the repository

```
git clone https://github.com/<your-username>/<repo-name>.git
cd <repo-name>
```

Your structure should look like:

```
.
├── backend/
└── frontend/
```

---

### 2️⃣ Start the backend (API + SQLite)

Open **Terminal Window #1**:

```
cd backend
npm install
npm start
```

This will:

* Install Express, SQLite, and dependencies
* Create or open `401k.db`
* Auto-create tables and seed mock data
* Start API at [http://localhost:3001](http://localhost:3001)

Leave this terminal running.

---

### 3️⃣ Start the frontend (React + Vite)

Open **Terminal Window #2**:

```
cd frontend
npm install
npm run dev
```

Vite will print a URL such as:

```
http://localhost:5173/
```

Open this in your browser.

---

## 🎨 Using the App

Once both servers are running:

1. App loads user profile, salary, YTD contributions, and saved rates.
2. Choose **Percentage** or **Fixed Amount**.
3. Adjust slider or numeric input.
4. View:

   * Per paycheck & annual contributions
   * Employer match
   * Retirement projection chart
   * Balance at age 65
   * Impact of saving +1% more
5. Click **Save** to persist settings to the backend.
6. Refresh the page to verify persistence.

---

## 🏗 Architecture

### Frontend (React + Vite)

* React single-page UI
* Tailwind CSS
* Recharts for projection graph
* Fetches data from backend REST API

### Backend (Node + Express)

* REST server
* SQLite DB for persistence
* Auto-creates tables & mock data
* Exposes `/api/*` endpoints

### Database (SQLite)

* File-based (`401k.db`)
* Tables: `users`, `contributions`, `contribution_history`

---

## 📦 API Endpoints

### `GET /api/user/:userId`

Returns mock user profile (age, salary).

### `GET /api/contributions/:userId`

Returns most recent contribution settings.

### `POST /api/contributions/:userId`

Updates settings.

Body example:

```
{
  "contribution_type": "percentage",
  "contribution_value": 6
}
```

### `GET /api/contributions/:userId/ytd`

Returns mock YTD total.

### `GET /api/contributions/:userId/history`

Returns historical contributions.

### `GET /api/health`

Health check.

---

## 🧮 Key Financial Logic

### Per paycheck contribution

Percentage mode:

```
perPaycheck = (salary * percent / 100) / 26
```

Fixed mode:

```
perPaycheck = enteredDollarAmount
```

### Annual contribution

```
annual = perPaycheck × 26
```

### Employer match (simple example)

```
maxMatchBase = salary × 0.06
match = min(employeeAnnual, maxMatchBase) × 0.5
```

### Retirement projection (future value of annuity)

```
FV = PMT × ((1+r)^n − 1) / r
```

Where:

* PMT = monthly contribution (employee + employer match)
* r = monthly return (e.g., 7% / 12)
* n = number of months until retirement

---

## 🧪 Manual Testing

1. Start backend.
2. Start frontend.
3. Load the UI and confirm salary + YTD values show.
4. Switch between % and $.
5. Adjust slider → numbers and chart update instantly.
6. Save settings → refresh page → values persist from DB.

---

## 🐛 Troubleshooting

### Backend errors

Delete DB and restart:

```
cd backend
rm 401k.db
npm start
```

### Frontend blank

* Ensure you're inside `frontend/` when running `npm run dev`.
* Check browser console.

### CORS issues

Restart the backend.

---