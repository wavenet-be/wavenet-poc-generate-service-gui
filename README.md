# Open Brewery DB — Testing GUI

> A free dataset and API with public information on breweries, cideries, brewpubs, and bottleshops.

## Quick Start

```bash
# 1. Install dependencies
yarn install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local and set SERVICE_BASE_URL

# 3. Run development server
yarn dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `SERVICE_BASE_URL` | Yes | Base URL of the target service, e.g. `https://api.openbrewerydb.org` |

## API Endpoints

| Method | Path | Summary |
|---|---|---|
| GET | `/v1/breweries` | List Breweries |
| GET | `/v1/breweries/{obdb-id}` | Get a Single Brewery |
| GET | `/v1/breweries/random` | Get a Random Brewery |
| GET | `/v1/breweries/search` | Search Breweries |
| GET | `/v1/breweries/meta` | Get Metadata |

## Docker

```bash
docker build -t open-brewery-db-gui .
docker run -p 3000:3000 -e SERVICE_BASE_URL=https://api.openbrewerydb.org open-brewery-db-gui
```

## Contract

The API surface is defined in [`src/contract/contract.json`](src/contract/contract.json) (OpenAPI 3.0.3).
To update it, replace the file and restart the dev server — the GUI rebuilds automatically.
