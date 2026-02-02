# Trade Journal - Professional Trading Journal App

A comprehensive trading journal application similar to Tradezella, with complete features for tracking, analyzing, and improving your trading performance.

## Features

### Core Features
- ✅ **Trade Management**: Complete CRUD operations for trades
- ✅ **Performance Analytics**: Comprehensive statistics and metrics
- ✅ **Trade Filtering**: Advanced search and filter capabilities
- ✅ **Charts & Visualizations**: P&L charts, win rate, equity curve
- ✅ **Risk Management**: Position sizing, risk metrics
- ✅ **Trade Tagging**: Categorize and organize trades
- ✅ **Journal Entries**: Daily trading journal with notes
- ✅ **Import/Export**: CSV import/export functionality

### Broker Integrations
- ✅ **Tradovate**: Futures trading platform integration
- ✅ **DXTrade**: Forex and CFD broker integration
- ✅ **MetaTrader 5**: Popular MT5 platform integration
- ✅ **NinjaTrader**: Advanced trading platform integration
- ✅ **cTrader**: Professional trading platform integration

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI + shadcn/ui
- **Charts**: Recharts

## Getting Started

### Option 1: Docker Compose (Recommended)

#### Prerequisites
- Docker and Docker Compose

#### Quick Start

1. Clone the repository and navigate to the project:
```bash
cd tradeJournal
```

2. Copy environment file:
```bash
cp .env.example .env
```

3. Start services with Docker Compose:
```bash
# For development
docker compose -f docker-compose.dev.yml up -d

# Or for production
docker compose up -d
```

4. Run database migrations:
```bash
# If using docker-compose.dev.yml, migrations run automatically
# Otherwise, run manually:
docker-compose exec app npx prisma migrate deploy
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

#### Docker Commands

```bash
# Start services
docker compose -f docker-compose.dev.yml up -d

# Stop services
docker compose -f docker-compose.dev.yml down

# View logs
docker compose -f docker-compose.dev.yml logs -f

# Access database
docker compose -f docker-compose.dev.yml exec postgres psql -U tradejournal -d tradejournal

# Run Prisma commands
docker compose -f docker-compose.dev.yml exec app npx prisma studio
docker compose -f docker-compose.dev.yml exec app npx prisma migrate dev
```

### Option 2: Local Development

#### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 15+ (or use Docker for just the database)

#### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up PostgreSQL database:
```bash
# Create database
createdb tradejournal

# Or using psql:
psql -U postgres -c "CREATE DATABASE tradejournal;"
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env and update DATABASE_URL if needed
```

4. Set up the database:
```bash
npm run db:generate
npm run db:push
# Or for migrations:
npm run db:migrate
```

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

### Database Setup

The application uses PostgreSQL. You can either:

1. **Use Docker Compose** (easiest):
   ```bash
   docker-compose -f docker-compose.dev.yml up postgres -d
   ```

2. **Install PostgreSQL locally**:
   - macOS: `brew install postgresql@15`
   - Ubuntu: `sudo apt-get install postgresql-15`
   - Windows: Download from [postgresql.org](https://www.postgresql.org/download/)

3. **Use a cloud database** (e.g., Supabase, Railway, Neon):
   - Update `DATABASE_URL` in `.env` with your connection string

## Broker Integration Setup

### Tradovate

1. Go to Settings > API in your Tradovate account
2. Create an API application to get `appId` and `appSecret`
3. Use your Tradovate username and password
4. Enter your account ID

**Required Credentials:**
- Username
- Password
- App ID
- App Secret
- Account ID

### DXTrade

1. Contact your DXTrade broker for API access
2. Obtain your API credentials

**Required Credentials:**
- Username
- Password
- Server (demo/live)
- Account ID

### MetaTrader 5

1. MT5 integration requires broker-specific API setup
2. Some brokers provide REST API access
3. May require MQL5 bridge or broker-specific implementation

**Required Credentials:**
- Login
- Password
- Server
- API URL (broker-specific)

### NinjaTrader

1. Contact NinjaTrader or your broker for API access
2. Obtain API key and secret

**Required Credentials:**
- API Key
- API Secret
- Account ID
- API URL (broker-specific)

### cTrader

1. Contact your cTrader broker for API access
2. Obtain OAuth client credentials

**Required Credentials:**
- Client ID
- Client Secret
- Account ID
- API URL (broker-specific)

## Usage

### Adding Trades

1. Navigate to **Trades** page
2. Click **Add Trade** button
3. Fill in trade details:
   - Symbol, instrument type, direction
   - Entry/exit dates and prices
   - Position size, stop loss, take profit
   - Strategy, setup, timeframe
   - Notes and tags

### Connecting Brokers

1. Navigate to **Brokers** page
2. Click **Connect Broker**
3. Select your broker platform
4. Enter credentials and test connection
5. Click **Sync** to import trades automatically

### Viewing Analytics

1. Navigate to **Dashboard** for overview
2. Go to **Analytics** for detailed metrics:
   - Win rate, profit factor
   - Strategy performance
   - Instrument performance
   - Monthly P&L
   - Equity curve

### Journaling

1. Navigate to **Journal** page
2. Create daily entries with:
   - Trading notes
   - Lessons learned
   - Goals and reflections

## Project Structure

```
tradeJournal/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── app/
│   │   ├── api/               # API routes
│   │   │   ├── trades/        # Trade CRUD
│   │   │   ├── brokers/       # Broker management
│   │   │   ├── analytics/     # Analytics calculations
│   │   │   └── journal/       # Journal entries
│   │   ├── brokers/           # Broker management page
│   │   ├── trades/            # Trades list page
│   │   ├── analytics/         # Analytics page
│   │   ├── journal/           # Journal page
│   │   └── page.tsx           # Dashboard
│   ├── components/
│   │   ├── brokers/           # Broker components
│   │   ├── trades/            # Trade components
│   │   ├── layout/            # Layout components
│   │   └── ui/                # UI components
│   └── lib/
│       ├── brokers/           # Broker integration modules
│       │   ├── base.ts        # Base integration class
│       │   ├── tradovate.ts
│       │   ├── dxtrade.ts
│       │   ├── metatrader5.ts
│       │   ├── ninjatrader.ts
│       │   └── ctrader.ts
│       ├── db.ts              # Prisma client
│       └── utils.ts           # Utility functions
└── package.json
```

## Database Schema

### Trade
- Complete trade information
- Links to broker accounts
- Supports tags and notes

### BrokerAccount
- Broker connection credentials
- Sync settings and status

### BrokerSync
- Sync history and results
- Error tracking

### Tag
- Trade categorization

### JournalEntry
- Daily trading journal

## API Endpoints

### Trades
- `GET /api/trades` - List trades (with filters)
- `POST /api/trades` - Create trade
- `GET /api/trades/[id]` - Get trade
- `PUT /api/trades/[id]` - Update trade
- `DELETE /api/trades/[id]` - Delete trade

### Brokers
- `GET /api/brokers` - List broker accounts
- `POST /api/brokers` - Connect broker
- `GET /api/brokers/[id]` - Get broker account
- `PUT /api/brokers/[id]` - Update broker account
- `DELETE /api/brokers/[id]` - Delete broker account
- `POST /api/brokers/[id]/sync` - Sync trades
- `POST /api/brokers/[id]/test` - Test connection

### Analytics
- `GET /api/analytics` - Get performance analytics

### Journal
- `GET /api/journal` - List journal entries
- `POST /api/journal` - Create journal entry

## Security Notes

⚠️ **Important**: In production, you should:
- Encrypt broker credentials before storing
- Use environment variables for sensitive data
- Implement proper authentication
- Use HTTPS for all API calls
- Add rate limiting to API endpoints

## Development

### Database Commands
```bash
npm run db:generate    # Generate Prisma client
npm run db:push        # Push schema changes
npm run db:migrate     # Create migration
npm run db:studio      # Open Prisma Studio
```

### Docker Development

```bash
# Start development environment
docker compose -f docker-compose.dev.yml up -d

# View logs
docker compose -f docker-compose.dev.yml logs -f app

# Run commands in container
docker compose -f docker-compose.dev.yml exec app npm run db:studio
docker compose -f docker-compose.dev.yml exec app npm run db:migrate

# Rebuild containers
docker compose -f docker-compose.dev.yml build --no-cache
```

### Build for Production

#### Using Docker
```bash
docker-compose build
docker-compose up -d
```

#### Local Build
```bash
npm run build
npm start
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT

## Support

For issues or questions, please open an issue on GitHub.

