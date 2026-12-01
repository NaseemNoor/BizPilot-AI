// BIZPILOT AI SCRIPT.JS

// WELCOME MESSAGE
function showMessage() {
    const message = document.getElementById("message");

    if (message) {
        message.innerText =
            "Welcome! Your BizPilot AI journey starts here.";
    }
}


// SIGN UP FUNCTIONALITY
const signupForm = document.getElementById("signupForm");

if (signupForm) {
    signupForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        const user = {
            name: document.getElementById("fullName").value.trim(),
            username: document.getElementById("newUsername").value.trim(),
            email: document.getElementById("newEmail").value.trim(),
            password: document.getElementById("newPassword").value
        };

        try {
            const response = await fetch("/api/auth/signup", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(user)
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "Signup failed.");
                return;
            }

            alert("Account Created Successfully!");
            window.location.href = "./login.html";

        } catch (error) {
            console.error("Signup error:", error);
            alert("Backend connection failed. Please check server.js.");
        }
    });
}


// LOGIN FUNCTIONALITY
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        const identifier =
            document.getElementById("loginIdentifier").value.trim();

        const password =
            document.getElementById("loginPassword").value;

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    identifier: identifier,
                    password: password
                })
            });

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "Login failed.");
                return;
            }

            // Store only basic user information, never the password
            localStorage.setItem(
                "bizpilotUser",
                JSON.stringify(result.user)
            );

            alert("Login Successful! Welcome to BizPilot AI.");
            window.location.assign("./dashboard.html");

        } catch (error) {
            console.error("Login error:", error);
            alert("Backend connection failed. Please check server.js.");
        }
    });
}