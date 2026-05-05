# EV P2P Charger Sharing Network

A complete production-grade full-stack web platform inspired by Uber and Ola, designed for EV charger sharing.

## Tech Stack
- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS, Framer Motion
- **Backend**: Node.js, Express, TypeScript, Socket.io (Real-time events)
- **Primary Database**: PostgreSQL (Users, Chargers, Bookings)
- **Vehicle Database**: MongoDB (Vehicle Specs)
- **Caching & Pub/Sub**: Redis
- **DevOps**: Docker, Docker Compose, Kubernetes
- **AI**: Integrated Chatbot Assistant

## Setup Instructions

### Local Development (Docker Compose)
The easiest way to run the entire stack locally is using Docker Compose.

1. Ensure you have Docker and Docker Compose installed.
2. In the root directory, run:
   \`\`\`bash
   docker-compose up --build
   \`\`\`
3. Access the application:
   - **Frontend UI**: http://localhost:80 (via Nginx) or http://localhost:3000
   - **Backend API**: http://localhost:5000/api/health

### Kubernetes Deployment
If you want to deploy to a Kubernetes cluster (e.g., Minikube):

1. Apply the manifests:
   \`\`\`bash
   kubectl apply -f k8s/manifests.yaml
   \`\`\`
2. Access via Ingress (ensure your cluster has an ingress controller running).

## Features Implemented
- **Uber/Ola Style UI**: Slick, dark-mode design with glowing animations and glassmorphism.
- **Animated Map Interactions**: Custom CSS map grid with pulsing charger pins using Framer Motion.
- **Real-Time Booking & Charging**: Socket.io integration to simulate live charging progress and cost calculation.
- **AI Chatbot Assistant**: Floating UI helper.
- **Microservices-Ready Backend Architecture**: Monolith Gateway ready to be split.
- **Strict Concurrency Safety**: PostgreSQL ready schemas for handling double bookings.

## Notes
- To use the official Google Maps API, update the Frontend to use `@react-google-maps/api` and supply your `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. The current setup uses a stylized visual mock to guarantee it runs smoothly out of the box without requiring API keys.
- The AI assistant defaults to a mock response if no `OPENAI_API_KEY` is provided in the `.env` or docker-compose config.
