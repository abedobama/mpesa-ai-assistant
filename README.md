
# 🟢 M-Pesa AI Assistant

> **AI-powered M-Pesa transaction analysis tool built for Kenyan mobile money users.** Upload your M-Pesa statement PDF and ask questions about your transactions in plain English. Get intelligent spending insights, financial summaries, and personalized budgeting advice.

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.104-009688?style=flat-square&logo=fastapi&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-RAG-purple?style=flat-square)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4-412991?style=flat-square&logo=openai&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

---



## 🎯 What It Does

M-Pesa AI Assistant transforms your raw M-Pesa PDF statements into actionable financial intelligence. It combines **document parsing**, **vector search**, and **large language models** to let you have a natural conversation about your money.

### Example Questions You Can Ask:

| Category | Example Questions |
|----------|-------------------|
| 💰 **Spending** | "What is my total spending this month?" |
| 👤 **People** | "Who did I send the most money to?" |
| 📊 **Averages** | "What is my average daily spending?" |
| 🔍 **Search** | "Show me all transactions above KES 5,000" |
| 📅 **Patterns** | "Do I spend more on weekends or weekdays?" |
| 📱 **Airtime** | "How much did I spend on airtime?" |
| 🏪 **Payments** | "List all my till/buy goods payments" |
| 📈 **Trends** | "Am I spending more or less than last month?" |
| 💡 **Advice** | "How can I reduce my spending?" |
| 📋 **Summary** | "Give me a complete financial summary" |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                    FRONTEND                          │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐     │
│  │Dashbd│ │ Chat │ │ Txns │ │Upload│ │Setngs│     │
│  └──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘     │
│     └────────┴────────┴────────┴────────┘           │
│              Plain HTML/CSS/JS                       │
│              Chart.js + Marked.js                    │
└──────────────────────┬──────────────────────────────┘
                       │ REST API (HTTP)
┌──────────────────────┴──────────────────────────────┐
│                  FASTAPI BACKEND                     │
│                                                      │
│  ┌──────────────┐  ┌──────────────┐                 │
│  │  PDF Parser   │  │  Transaction │                 │
│  │  (PyPDF2 +    │  │  Analyzer    │                 │
│  │   M-Pesa      │  │  (Pandas)    │                 │
│  │   regex)      │  │              │                 │
│  └──────┬───────┘  └──────┬───────┘                 │
│         │                  │                         │
│  ┌──────┴──────────────────┴───────┐                │
│  │         RAG PIPELINE             │                │
│  │                                  │                │
│  │  ┌────────────┐ ┌────────────┐  │                │
│  │  │ Embedding  │ │  LLM       │  │                │
│  │  │ Service    │ │  Service   │  │                │
│  │  │ (OpenAI /  │ │  (GPT-3.5/ │  │                │
│  │  │  fallback) │ │   GPT-4)   │  │                │
│  │  └─────┬──────┘ └─────┬──────┘  │                │
│  │        │               │         │                │
│  │  ┌─────┴──────────────┴──────┐  │                │
│  │  │      Vector Store          │  │                │
│  │  │      (ChromaDB)            │  │                │
│  │  └────────────────────────────┘  │                │
│  └──────────────────────────────────┘                │
└──────────────────────────────────────────────────────┘
```

---

## 🔄 How RAG Works

This application uses **Retrieval-Augmented Generation (RAG)** to provide accurate, context-aware answers about your M-Pesa transactions:

### Step 1: Document Ingestion
```
PDF Upload → Text Extraction (PyPDF2) → Transaction Parsing (Regex) → Structured Data
```

### Step 2: Embedding & Storage
```
Transactions → Natural Language Descriptions → Vector Embeddings (OpenAI/Fallback) → ChromaDB
```

### Step 3: Query Processing
```
User Question → Semantic Search (ChromaDB) → Relevant Transactions Retrieved
```

### Step 4: Response Generation
```
User Question + Retrieved Transactions + Full Context → GPT-3.5/4 → Intelligent Answer
```

**Why RAG?**
- 🎯 **Accuracy**: The AI only answers based on YOUR actual transaction data
- 📊 **Context**: Full statistical context (totals, averages, trends) is provided
- 🔍 **Relevance**: Vector search finds the most relevant transactions for each question
- 💡 **Intelligence**: GPT interprets the data and provides human-friendly insights

---

## 🛠️ Tech Stack

### Backend
| Technology | Purpose |
|------------|---------|
| **Python 3.11+** | Core language |
| **FastAPI** | High-performance REST API framework |
| **LangChain** | RAG pipeline orchestration |
| **OpenAI API** | LLM (GPT-3.5/GPT-4) and embeddings |
| **ChromaDB** | Vector database for semantic search |
| **PyPDF2** | PDF text extraction |
| **Pandas** | Data analysis and statistics |
| **Pydantic** | Data validation and schemas |
| **Uvicorn** | ASGI server |

### Frontend
| Technology | Purpose |
|------------|---------|
| **HTML5** | Structure |
| **CSS3** | Styling with CSS variables for theming |
| **JavaScript (ES6+)** | Application logic, SPA routing |
| **Chart.js** | Interactive data visualizations |
| **Marked.js** | Markdown rendering in chat |

---

## ✨ Features

### 📤 Smart PDF Upload
- Drag-and-drop upload zone
- Automatic M-Pesa statement parsing
- Multiple transaction format support
- File validation (PDF only, max 20MB)
- Progress animation
- Sample data loading for quick demo

### 📊 Interactive Dashboard
- 8 stat cards (totals, averages, trends)
- Spending by category doughnut chart
- Monthly spending trend line chart
- Daily transaction volume bar chart
- Transaction type breakdown chart
- Weekday spending comparison
- Top 10 recipients table

### 💬 AI Chat Assistant
- WhatsApp-style green theme
- Markdown-rendered responses
- Typing indicator animation
- Suggested starter questions
- Copy response button
- Chat history persistence
- Context-aware answers

### 📋 Transaction Explorer
- Searchable full-text search
- Filter by type, amount, recipient
- Sortable columns
- Pagination controls
- CSV export
- Responsive table design

### ⚙️ Customization
- Dark/Light theme toggle
- OpenAI model selection
- Temperature control
- Data management tools

---

## 📋 Prerequisites

Before you begin, ensure you have:

- **Python 3.11+** installed ([Download](https://www.python.org/downloads/))
- **OpenAI API Key** ([Get one here](https://platform.openai.com/api-keys))
- **Git** for cloning the repository
- A modern web browser (Chrome, Firefox, Edge, Safari)

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/mpesa-ai-assistant.git
cd mpesa-ai-assistant
```

### 2. Backend Setup

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create environment file
cp .env.example .env

# Edit .env and add your OpenAI API key
# OPENAI_API_KEY=sk-your-key-here
```

### 3. Configure Environment Variables

Edit `backend/.env`:

```env
OPENAI_API_KEY=sk-your-openai-api-key-here
MODEL_NAME=gpt-3.5-turbo
TEMPERATURE=0.3
CHROMA_PERSIST_DIR=./chroma_db
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=20971520
```

### 4. Start the Backend

```bash
# From the backend/ directory
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`

API docs at `http://localhost:8000/docs`

### 5. Start the Frontend

The frontend is plain HTML/CSS/JS — no build step needed!

**Option A: Direct file open**
```bash
# Simply open the file in your browser
open frontend/index.html
# or on Windows
start frontend/index.html
```

**Option B: Using Python's built-in server**
```bash
cd frontend
python -m http.server 3000
```
Then visit `http://localhost:3000`

**Option C: Using VS Code Live Server**
1. Install the "Live Server" extension in VS Code
2. Right-click `frontend/index.html`
3. Select "Open with Live Server"

### 6. Quick Start with Sample Data

1. Open the app in your browser
2. Go to **Upload** page
3. Click **"Load Sample Data (50 transactions)"**
4. Navigate to **Dashboard** to see analytics
5. Go to **Chat Assistant** and start asking questions!

---

## 🐳 Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up --build

# Backend: http://localhost:8000
# Frontend: http://localhost:3000
```

---

## 📡 API Documentation

### Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/upload` | Upload M-Pesa PDF statement |
| `POST` | `/api/upload/sample` | Load sample transaction data |
| `GET` | `/api/transactions` | Get transactions (with filters) |
| `GET` | `/api/transactions/stats` | Get transaction statistics |
| `GET` | `/api/transactions/search` | Semantic search transactions |
| `GET` | `/api/transactions/export` | Export transactions as CSV |
| `DELETE` | `/api/transactions` | Clear all transaction data |
| `POST` | `/api/chat` | Send chat message |
| `GET` | `/api/chat/history` | Get chat history |
| `DELETE` | `/api/chat/history` | Clear chat history |
| `GET` | `/api/settings` | Get current settings |
| `POST` | `/api/settings` | Update settings |
| `GET` | `/api/health` | Health check |

### Example: Send Chat Message

```bash
curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What is my total spending this month?"}'
```

### Example: Get Statistics

```bash
curl http://localhost:8000/api/transactions/stats
```

### Example: Search Transactions

```bash
curl "http://localhost:8000/api/transactions?query=naivas&transaction_type=Till&sort_by=amount&sort_order=desc"
```

---

## 📂 Project Structure

```
mpesa-ai-assistant/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI application entry point
│   │   ├── config.py            # Application configuration
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   └── schemas.py       # Pydantic data models
│   │   ├── routes/
│   │   │   ├── __init__.py
│   │   │   ├── upload.py        # File upload endpoints
│   │   │   ├── chat.py          # AI chat endpoints
│   │   │   └── transactions.py  # Transaction query endpoints
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── pdf_parser.py    # PDF text extraction
│   │   │   ├── transaction_analyzer.py  # Statistics engine
│   │   │   ├── embedding_service.py     # Vector embeddings
│   │   │   ├── vector_store.py  # ChromaDB operations
│   │   │   ├── llm_service.py   # OpenAI LLM interface
│   │   │   └── chat_service.py  # Chat conversation manager
│   │   ├── utils/
│   │   │   ├── __init__.py
│   │   │   ├── mpesa_parser.py  # M-Pesa format parser
│   │   │   ├── categorizer.py   # Transaction categorizer
│   │   │   └── helpers.py       # Shared utilities
│   │   └── core/
│   │       ├── __init__.py
│   │       └── rag_pipeline.py  # Main RAG orchestrator
│   ├── data/
│   │   └── sample_transactions.json  # 50 sample transactions
│   ├── uploads/                 # Uploaded PDFs (gitignored)
│   ├── chroma_db/               # Vector database (gitignored)
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── index.html               # Single-page application shell
│   ├── css/
│   │   ├── styles.css           # Global styles & theme
│   │   ├── dashboard.css        # Dashboard page styles
│   │   ├── chat.css             # Chat interface styles
│   │   ├── transactions.css     # Transaction table styles
│   │   ├── upload.css           # Upload page styles
│   │   └── settings.css         # Settings page styles
│   ├── js/
│   │   ├── app.js               # Application initialization
│   │   ├── router.js            # Client-side SPA router
│   │   ├── api.js               # Backend API client
│   │   ├── utils.js             # Shared helper functions
│   │   ├── charts.js            # Chart.js configurations
│   │   ├── dashboard.js         # Dashboard page module
│   │   ├── chat.js              # Chat page module
│   │   ├── transactions.js      # Transactions page module
│   │   ├── upload.js            # Upload page module
│   │   └── settings.js          # Settings page module
│   └── assets/
│       └── icons/
├── .gitignore
├── README.md
├── LICENSE
└── docker-compose.yml
```

---

## 🎨 Design System

### Color Palette

| Color | Hex | Usage |
|-------|-----|-------|
| 🟢 M-Pesa Green | `#00C853` | Primary actions, positive values |
| 🔴 Safaricom Red | `#E60000` | Warnings, negative values |
| 🔵 Dark BG | `#0f0f23` | Body background |
| 🟣 Card BG | `#1a1a3e` | Card backgrounds |
| ⚪ Text | `#ffffff` | Primary text |
| 🔘 Muted | `#a0a0c0` | Secondary text |

### Transaction Type Colors

| Type | Color | Badge |
|------|-------|-------|
| Sent | `#FF6384` | Pink/Red |
| Received | `#00C853` | Green |
| Till | `#36A2EB` | Blue |
| Paybill | `#FFCE56` | Yellow |
| Airtime | `#4BC0C0` | Teal |
| Withdrawal | `#9966FF` | Purple |
| Deposit | `#2ECC71` | Green |

---

## 🤔 Troubleshooting

### Backend won't start
```bash
# Make sure you're in the virtual environment
source venv/bin/activate  # or venv\Scripts\activate on Windows

# Reinstall dependencies
pip install -r requirements.txt --force-reinstall
```

### "Cannot connect to server" in frontend
- Ensure the backend is running on port 8000
- Check for CORS issues (the backend allows all origins by default)
- If using a different port, update `BASE_URL` in `frontend/js/api.js`

### AI responses not working
- Check that your OpenAI API key is set in Settings or `.env`
- Verify the key is valid at [platform.openai.com](https://platform.openai.com)
- Check backend logs for error details

### PDF parsing finds 0 transactions
- Ensure the PDF is an actual M-Pesa statement
- The parser handles multiple formats but may not recognize all layouts
- Try loading sample data first to verify the app works

### ChromaDB errors
```bash
# Clear the vector database
rm -rf backend/chroma_db
mkdir backend/chroma_db
```

---

## 🔮 Future Enhancements

- [ ] Multi-user support with authentication
- [ ] Budget goal setting and tracking
- [ ] Recurring transaction detection
- [ ] Anomaly/fraud detection
- [ ] WhatsApp bot integration
- [ ] Mobile-native app (React Native)
- [ ] More M-Pesa statement format support
- [ ] Export reports as PDF
- [ ] Bill prediction and reminders
- [ ] M-Pesa API direct integration

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## ⚠️ Disclaimer

This project is not affiliated with, endorsed by, or connected to Safaricom PLC or M-Pesa. M-Pesa and Safaricom are registered trademarks of Safaricom PLC. This is an independent open-source tool for personal financial analysis.

---

## 👨‍💻 Author

Built with ❤️ for the Kenyan developer community.

**Karibu sana!**
````

### 47. `LICENSE`

```
MIT License

Copyright (c) 2026 M-Pesa AI Assistant by Abednego Obama

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.