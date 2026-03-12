const express = require("express");
const mysql = require("mysql2");
const path = require("path");

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "eman123", 
    database: "complaint_sys"
});

db.connect((err) => {
    if (err) throw err;
    console.log("MySQL Connected...");
});

// Middleware: Validation
const validateComplaintInput = (req, res, next) => {
    const { name, phone, area, description } = req.body;
    if (!name || !phone || !area || !description) {
        return res.send(`
            <div style="background:#f0f4f8; color:#334155; height:100vh; display:flex; flex-direction:column; justify-content:center; align-items:center; font-family:sans-serif;">
                <h2 style="color:#f43f5e;">Missing Information</h2>
                <p>Please fill out all fields to submit your complaint.</p>
                <a href="/" style="color:#6366f1; text-decoration:none; font-weight:bold; margin-top:20px;">← Back to Form</a>
            </div>
        `);
    }
    next();
};

// --- HELPER: WRAPPER FOR LIGHT THEME ---
const lightLayout = (content) => `
    <div style="margin:0; font-family:'Inter', system-ui, sans-serif; background: #f8fafc; background-image: radial-gradient(#e2e8f0 1px, transparent 1px); background-size: 20px 20px; min-height:100vh; display:flex; justify-content:center; align-items:center; padding:20px;">
        ${content}
    </div>
`;

// --- ROUTES ---

app.get("/", (req, res) => res.sendFile(path.join(__dirname, "views", "register.html")));

app.get("/track", (req, res) => res.sendFile(path.join(__dirname, "views", "track.html")));

app.post("/track", (req, res) => {
    const complaintId = req.body.id;
    const sql = "SELECT * FROM complaints WHERE id = ?";

    db.query(sql, [complaintId], (err, result) => {
        if (err) throw err;

        if (result.length > 0) {
            const c = result[0];
            res.send(lightLayout(`
                <div style="background:white; padding:40px; border-radius:32px; box-shadow: 20px 20px 60px #d1d9e6, -20px -20px 60px #ffffff; width:100%; max-width:400px; text-align:center;">
                    <div style="display:inline-block; padding:10px 20px; background:linear-gradient(135deg, #818cf8, #c084fc); color:white; border-radius:15px; font-weight:bold; margin-bottom:20px; font-size:12px; letter-spacing:1px; text-transform:uppercase;">Tracking Record</div>
                    <h2 style="color:#1e293b; margin:0 0 10px 0;">Complaint Status</h2>
                    <div style="margin:25px 0; padding:25px; background:#f1f5f9; border-radius:24px; text-align:left;">
                        <label style="font-size:11px; color:#94a3b8; font-weight:bold; text-transform:uppercase;">Reference Number</label>
                        <p style="margin:4px 0 15px 0; color:#4338ca; font-weight:800; font-size:20px;">#${c.id}</p>
                        
                        <label style="font-size:11px; color:#94a3b8; font-weight:bold; text-transform:uppercase;">Submitted By</label>
                        <p style="margin:4px 0 15px 0; color:#334155; font-weight:500;">${c.citizen_name}</p>
                        
                        <hr style="border:0; border-top:2px dashed #e2e8f0; margin:15px 0;">
                        
                        <div style="display:flex; align-items:center; gap:10px;">
                             <div style="width:12px; height:12px; border-radius:50%; background:#22c55e; box-shadow: 0 0 10px #22c55e;"></div>
                             <span style="font-weight:700; color:#1e293b; font-size:18px;">${c.status}</span>
                        </div>
                    </div>
                    <a href="/track" style="color:#6366f1; text-decoration:none; font-size:14px; font-weight:600;">Search another ID</a>
                </div>
            `));
        } else {
            res.send(lightLayout(`
                <div style="background:white; padding:40px; border-radius:32px; text-align:center; box-shadow: 20px 20px 60px #d1d9e6;">
                    <h2 style="color:#f43f5e;">ID Not Found</h2>
                    <p style="color:#64748b;">We couldn't find a record for <strong>#${complaintId}</strong></p>
                    <a href="/track" style="display:inline-block; margin-top:15px; padding:10px 25px; background:#6366f1; color:white; border-radius:12px; text-decoration:none;">Try Again</a>
                </div>
            `));
        }
    });
});

app.post("/submit", validateComplaintInput, (req, res) => {
    const { name, phone, email, area, description } = req.body;
    const sql = `INSERT INTO complaints (citizen_name, phone, email, area, description, status) VALUES (?, ?, ?, ?, ?, 'Pending')`;
    db.query(sql, [name, phone, email, area, description], (err, result) => {
        if (err) throw err;
        res.send(lightLayout(`
            <div style="background:white; padding:50px; border-radius:40px; box-shadow: 30px 30px 60px #d1d9e6; text-align:center; max-width:450px;">
                <div style="width:80px; height:80px; background:#ecfdf5; color:#10b981; border-radius:50%; display:flex; align-items:center; justify-content:center; margin:0 auto 20px; font-size:40px;">✓</div>
                <h2 style="color:#1e293b; font-size:24px; margin-bottom:10px;">Submission Received</h2>
                <p style="color:#64748b;">Your unique tracking ID is:</p>
                <div style="font-size:48px; font-weight:900; background: linear-gradient(to right, #6366f1, #a855f7); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin:15px 0;">${result.insertId}</div>
                <p style="font-size:13px; color:#94a3b8; margin-bottom:30px;">Use this ID to check the status of your complaint later.</p>
                <a href="/track" style="padding:15px 35px; background:#1e293b; color:white; border-radius:16px; text-decoration:none; font-weight:bold; box-shadow: 0 10px 20px rgba(0,0,0,0.1);">Track Status</a>
            </div>
        `));
    });
});

const fs = require("fs"); // Add this at the top of server.js with other requires

app.get("/admin", (req, res) => {
    const sql = "SELECT * FROM complaints ORDER BY id DESC"; 
    db.query(sql, (err, results) => {
        if (err) throw err;

        // Map the database results into HTML table rows
        let rows = results.map(c => `
            <tr>
                <td>${c.id}</td>
                <td>${c.citizen_name}</td>
                <td>${c.area}</td>
                <td><span class="status-pill">${c.status}</span></td>
                <td>
                    <form action="/update" method="POST">
                        <input type="hidden" name="id" value="${c.id}">
                        <select name="status">
                            <option value="Pending" ${c.status === 'Pending' ? 'selected' : ''}>Pending</option>
                            <option value="In Progress" ${c.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                            <option value="Resolved" ${c.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
                        </select>
                        <button type="submit" class="update-btn">Update</button>
                    </form>
                </td>
            </tr>`).join("");

        // Read your admin.html file and inject the rows
        fs.readFile(path.join(__dirname, "views", "admin.html"), "utf8", (err, data) => {
            if (err) throw err;
            
            // This replaces the static row in your HTML with the dynamic rows from DB
            const updatedHtml = data.replace(
                /<tbody>[\s\S]*?<\/tbody>/, 
                `<tbody>${rows}</tbody>`
            ).replace(
                /<div class="stats-badge">.*?<\/div>/,
                `<div class="stats-badge">Total Complaints: ${results.length}</div>`
            );
            
            res.send(updatedHtml);
        });
    });
});

app.post("/update", (req, res) => {
    db.query("UPDATE complaints SET status = ? WHERE id = ?", [req.body.status, req.body.id], () => res.redirect("/admin"));
});

app.post("/delete", (req, res) => {
    db.query("DELETE FROM complaints WHERE id = ?", [req.body.id], () => res.redirect("/admin"));
});

app.listen(3000, () => console.log("Server running on http://localhost:3000"));

