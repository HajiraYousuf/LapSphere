# LabSphere – AI-Powered Virtual Science Lab

**Learn • Experiment • Discover**

LabSphere is an AI-powered virtual science laboratory designed to help students understand scientific concepts through interactive experiments, AI-generated simulations, and guided learning experiences.

Instead of only reading theoretical explanations, students can describe an experiment using natural language and explore how it works through visual simulations.

---

## Overview

LabSphere aims to make science education more interactive, accessible, and engaging by combining artificial intelligence with virtual laboratory experiences.

Students can explore scientific concepts, perform simulated experiments, ask questions, and learn from AI-generated explanations.

## Features

### 🧪 Chemistry Laboratory
- AI-powered chemical reaction simulations.
- Generate experiments from natural-language prompts.
- Visual reaction effects, including flames, bubbles, smoke, explosions, and color changes.
- Display experiment results and scientific explanations.
- Learn about chemical reactions and laboratory safety.

### ⚡ Physics Laboratory
- AI-generated physics experiments.
- Interactive electrical circuit simulations.
- Visual connections between batteries, bulbs, switches, and resistors.
- Sequential wire animations.
- Bulbs illuminate when the circuit is completed and the switch is on.
- Display voltage, resistance, current, and power.
- Learn fundamental electrical principles.

### 🤖 AI Tutor
- Ask science-related questions.
- Receive AI-generated explanations.
- Explore complex concepts through guided learning.
- Get help understanding experiments and their results.

### 📊 Learning Experience
- Interactive visual learning.
- Experiment-based education.
- Scientific explanations and learning points.
- Student-friendly interface.

---

## Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Lucide React
- SVG-based visual simulations

### Backend
- Python
- Django
- Django REST Framework / Django HTTP APIs
- AI integration services

### Artificial Intelligence
- Anthropic Claude
- OpenRouter
- AI-powered experiment generation
- Structured JSON responses for visual simulations

---

## Project Structure

```text
LabSphere/
│
├── frontend/
│   ├── app/
│   ├── components/
│   │   ├── Chemistry/
│   │   ├── Physics/
│   │   └── Tutor/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── agent/
│   │   ├── views.py
│   │   ├── service.py
│   │   └── urls.py
│   │
│   ├── core/
│   ├── manage.py
│   └── requirements.txt
│
└── README.md
```

*The structure above is a representative overview; adjust folder names to match the actual repository.*

---

## Getting Started

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd LabSphere
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Start the development server:

```bash
npm run dev
```

Frontend runs at:

```text
http://localhost:3000
```

### 3. Backend Setup

Open another terminal:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file inside the backend directory:

```env
ANTHROPIC_API_KEY=YOUR_ANTHROPIC_API_KEY
ANTHROPIC_MODEL=YOUR_SUPPORTED_CLAUDE_MODEL

OPENROUTER_API_KEY=YOUR_OPENROUTER_API_KEY
PHYSICS_OPENROUTER_MODEL=YOUR_OPENROUTER_MODEL
```

**Security:** Never commit `.env` files or expose API keys in frontend code or public repositories.

### 5. Run the Backend

```bash
python manage.py migrate
python manage.py runserver
```

Backend runs at:

```text
http://127.0.0.1:8000
```

---

## API Endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/api/react/` | POST | AI-powered Chemistry experiments |
| `/api/tutor/` | POST | AI science tutoring |
| `/api/physics/` | POST | AI-generated Physics experiments |

### Physics API Example

Request:

```json
{
  "prompt": "Create a series circuit with a 6V battery and two bulbs."
}
```

Expected response structure:

```json
{
  "success": true,
  "plan": {
    "title": "Series Circuit",
    "explanation": "A series circuit connects components in one continuous path.",
    "circuit_type": "series",
    "components": [],
    "connections": [],
    "circuit_closed": true,
    "total_voltage": 6,
    "total_resistance": 10,
    "current": 0.6,
    "power": 3.6,
    "learning_points": []
  }
}
```

*Example response structure; actual values and components depend on the generated experiment.*

---

## AI Architecture

LabSphere uses AI services to transform student prompts into structured experiment plans.

**Physics AI workflow:**

1. Student submits an experiment prompt.
2. Backend sends the prompt to Anthropic Claude.
3. If the primary provider fails, OpenRouter is used as a fallback.
4. The generated response is parsed and validated.
5. The frontend receives structured experiment data.
6. Components and connections are rendered visually.
7. Wires connect sequentially, followed by the circuit's visual activation.

---

## Safety

LabSphere is an educational simulation platform.

- Experiments are virtual representations.
- Students should not reproduce potentially dangerous experiments without qualified supervision.
- AI-generated results should be checked against trusted scientific references.
- Electrical simulations should not be treated as instructions for working with real electrical equipment.

---

## Project Goals

LabSphere aims to:

- Make science education more engaging and accessible.
- Help students understand scientific principles visually.
- Encourage experimentation and curiosity.
- Combine AI with interactive educational simulations.
- Provide a unified virtual environment for learning Chemistry and Physics.

---

## Contributing

Contributions, ideas, and improvements are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Submit a pull request.

---

## License

Add your preferred open-source license before distributing this project.

---

**LabSphere – Learn Science by Exploring It.**