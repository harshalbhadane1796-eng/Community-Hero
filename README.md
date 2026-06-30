# Community Hero: AI-Powered Infrastructure Reporting Platform

![Python](https://img.shields.io/badge/Python-3.9%2B-blue)
![Streamlit](https://img.shields.io/badge/Streamlit-1.28%2B-red)
![Google Cloud](https://img.shields.io/badge/Google%20Cloud-APIs-4285F4)

## Problem Statement

Communities frequently face issues such as potholes, water leakages, damaged streetlights, and waste management concerns. Reporting these issues is fragmented, difficult to track, and lacks transparency. Citizens struggle to report problems, and officials lack real-time visibility into infrastructure failures.

## Solution Overview

**Community Hero** is an AI-powered platform that enables citizens to report infrastructure issues through images, while AI intelligently categorizes and prioritizes them. Municipal officials gain transparency through a dedicated dashboard, tracking issue resolution in real-time.

The system goes beyond basic reporting by:
- Using Gemini Vision AI to auto-categorize issues from photos
- Scoring issue severity to prioritize urgent infrastructure failures
- Detecting geographic hotspots to reveal systemic infrastructure problems
- Providing transparent tracking from citizen report to official resolution

## Key Features

### For Citizens
- **Image-based reporting**: Upload a photo of the infrastructure issue (pothole, streetlight, waste, water leak)
- **Auto-categorization**: AI instantly tags the issue type
- **Map visualization**: See all reported issues on an interactive map, filtered by type and status
- **Real-time tracking**: Watch as municipal officials resolve your report
- **Impact dashboard**: See community metrics—how many issues resolved, average resolution time, hotspots

### For Municipal Officials (Stretch Feature)
- **Dedicated dashboard**: View all citizen reports with AI severity scoring
- **Issue assignment**: Mark issues as "In Progress" and assign to crews
- **Resolution tracking**: Upload before/after photos when fixing issues
- **Accountability**: Full audit trail of report → resolution

### AI-Powered Intelligence
- **Severity scoring**: Gemini Vision analyzes images to detect urgency (e.g., "traffic-blocking pothole" vs. "cosmetic pothole")
- **Geo-clustering**: Automatically detect hotspots—areas with high issue concentration
- **Pattern detection**: Predict infrastructure failure zones

## Technologies Used

### Core Stack
- **Frontend**: Streamlit (Python web framework)
- **Backend**: Python with Streamlit (monolithic app)
- **Database**: Firestore (real-time document storage)
- **AI/ML**: Google Gemini Vision API

### Google Technologies
- **Google Gemini API**: Image understanding and severity scoring
- **Google Cloud Firestore**: Issue storage, geo-queries, real-time updates
- **Google Maps Embed API**: Interactive map visualization
- **Google Cloud Run**: Production deployment

### Libraries
- `streamlit>=1.28`
- `google-cloud-firestore`
- `google-generativeai`
- `python-dotenv`
- `Pillow`
- `folium` / `streamlit-folium` (for enhanced maps)

## Project Structure

```
community-hero/
├── README.md
├── requirements.txt
├── .env.example
├── app.py                  # Main Streamlit app
├── config.py               # Configuration (API keys, constants)
├── models/
│   ├── issue.py            # Issue data model
│   └── severity_scorer.py   # AI severity scoring logic
├── services/
│   ├── firestore_service.py # Database operations
│   ├── gemini_service.py     # Gemini Vision API wrapper
│   └── maps_service.py       # Map rendering helpers
├── pages/
│   ├── citizen_report.py     # Issue reporting interface
│   ├── map_view.py           # Interactive map dashboard
│   ├── impact_metrics.py      # Community impact stats
│   └── official_dashboard.py  # (Stretch) Municipal staff view
├── assets/
│   └── screenshots/          # Demo screenshots
└── tests/
    └── test_severity_scorer.py
```

## Installation & Setup

### Prerequisites
- Python 3.9+
- Google Cloud project with Gemini API and Firestore enabled
- Streamlit Cloud account (for deployment)

### Local Development

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/community-hero.git
   cd community-hero
   ```

2. **Create a virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up Google Cloud credentials**
   - Create a Google Cloud project
   - Enable Gemini API, Firestore, and Maps API
   - Download service account JSON key
   - Copy `.env.example` to `.env` and add your credentials:
     ```
     GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account.json
     GEMINI_API_KEY=your_gemini_api_key
     FIRESTORE_PROJECT_ID=your-project-id
     ```

5. **Run the app**
   ```bash
   streamlit run app.py
   ```
   Open [http://localhost:8501](http://localhost:8501) in your browser.

## Usage

### Reporting an Issue (Citizen Flow)
1. Open "Report Issue" tab
2. Capture or upload a photo of the infrastructure problem
3. Enter location (auto-detected if GPS available) or manual entry
4. Submit—AI instantly categorizes and uploads to map
5. Get a tracking ID to monitor resolution status

### Viewing & Filtering (Citizen Dashboard)
1. Open "Community Issues" tab
2. See all reported issues on the map
3. Filter by issue type (pothole, streetlight, waste, water) or status
4. Click a marker to view details, photos, resolution progress

### Impact Metrics (Community Dashboard)
1. Open "Impact" tab
2. View statistics:
   - Total issues reported
   - Issues by type & status
   - Resolution time trends
   - Hotspot locations
   - Community engagement metrics

### Municipal Dashboard (Stretch Feature)
1. Officials login with separate credentials
2. View all reports with AI severity scores
3. Assign issues to repair crews
4. Mark "In Progress" → "Resolved" with completion photos
5. Citizens receive notifications when issues are fixed

## API Endpoints (if applicable)

If running with a separate backend (stretch):
- `POST /api/issues` - Submit new issue report
- `GET /api/issues` - Fetch all issues (with filters)
- `GET /api/hotspots` - Get geo-clustered hotspots
- `PATCH /api/issues/{id}` - Update issue status (officials only)

## Deployment

### Deploy to Streamlit Cloud (Recommended)
1. Push code to GitHub
2. Go to [streamlit.io/cloud](https://streamlit.io/cloud)
3. Connect your GitHub repo
4. Set environment variables in Streamlit settings
5. Deploy—live in seconds

### Deploy to Google Cloud Run
```bash
# Create Dockerfile (see deployment guide)
gcloud run deploy community-hero \
  --source . \
  --platform managed \
  --region us-central1
```

## Evaluation Matrix Alignment

| Criteria | Weight | How We Shine |
|----------|--------|-------------|
| Problem Solving & Impact (20%) | 20% | Real civic infrastructure reporting with AI prioritization saves government time & money |
| Agentic Depth (20%) | 20% | Gemini Vision auto-categorizes issues; severity scorer is autonomous AI |
| Innovation & Creativity (20%) | 20% | Geo-clustering + hotspot detection reveals systemic infrastructure failures—competitors don't do this |
| Google Technologies (15%) | 15% | Gemini API, Firestore, Maps API, Cloud Run—all 4 used meaningfully |
| Product Experience & Design (10%) | 10% | Clean Streamlit UI, intuitive citizen/official workflows |
| Technical Implementation (10%) | 10% | Proper error handling, real-time Firestore sync, geo-queries |
| Completeness & Usability (5%) | 5% | End-to-end citizen reporting → impact dashboard |

## Demo

### Screenshots
- [Citizen reporting interface](assets/screenshots/report.png)
- [Community issues map](assets/screenshots/map.png)
- [Impact metrics dashboard](assets/screenshots/metrics.png)

### Sample Data
The app includes pre-loaded demo issues for testing (toggle in settings).

## Contributing

Contributions welcome! Please:
1. Fork the repo
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit changes (`git commit -am 'Add feature'`)
4. Push to branch (`git push origin feature/your-feature`)
5. Open a Pull Request

## License

MIT License - see LICENSE file for details.

## Team

- **Member 4 (You)**: Dashboard & Product Lead, AI Integration
- *Built for the BAH ISRO 2026 National Hackathon*

## Support

Questions? Open an issue on GitHub or reach out to the team.

---

**Last updated**: 2026-06-30
