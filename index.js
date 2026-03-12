import 'dotenv/config'
import express from 'express'
import session from 'express-session'

const app = express()
app.use(express.json())

app.use(
    session({
        secret: "chatbot-secret",
        resave: false,
        saveUninitialized: true
    })
)

app.post("/chat", async (req, res) => {

    const { userMessage } = req.body

    // initialize session values
    if (!req.session.messageHistory) {
        req.session.messageHistory = [
            { role: "system", content: "You are a helpful assistant helping users learn coding." }
        ]
    }

    if (!req.session.messageCount) {
        req.session.messageCount = 0
    }

    // message limit
    if (req.session.messageCount >= 1) {
        return res.status(429).json({
            message: "You reached your message limit"
        })
    }

    req.session.messageHistory.push({
        role: "user",
        content: userMessage
    })

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: "arcee-ai/trinity-mini:free",
            messages: req.session.messageHistory
        })
    })

    const data = await response.json()
    const reply = data.choices[0].message.content

    req.session.messageHistory.push({
        role: "assistant",
        content: reply
    })

    req.session.messageCount++

    res.json({ reply })
})

app.listen(3000, () => {
    console.log("Server running on port 3000")
})