# FibDetect – central database version

## Run (one terminal, needs Node 22.13 or newer)
    npm install
    npm run app

Open http://localhost:3000
Other people on the same Wi-Fi open the "Others on the same Wi-Fi" link it prints.

## Where the data is
- Database file: server/data.db (SQLite)
- In the app: "View Collected Data" -> export Sessions / Questions / Players CSV or download the database.

## Dev mode (optional, two terminals)
    npm run server      (terminal 1)
    npm run dev         (terminal 2, open http://localhost:5173)
