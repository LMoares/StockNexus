# StockNexus

StockNexus is a product catalog and request workspace. Employees request items from the catalog, and their assigned managers approve or deny those requests. The React frontend uses an ASP.NET Core API backed by PostgreSQL.

## Features and roles

| Role | Workspace access |
| --- | --- |
| Employee | Browse the catalog, submit requests with a quantity, and track their own requests and manager messages. |
| Manager | Filter and review assigned requests, add and delete products, and create employee and manager accounts. |
| Administrator | Browse, add, and delete products and create accounts for all three roles. |

All signed-in users can search the catalog by product description and view their account details. Managers can select pending rows in the request table and approve or deny them with an optional shared message of up to 500 characters. Each decision is saved separately, and the table reports any failures. Deleting a product also deletes its associated request history through the database relationship.

## Project structure

| Project | Stack and responsibility |
| --- | --- |
| `StockNexusWeb/` | React, TypeScript, React Router, Tailwind CSS, and Vite. Contains the sign-in flow, role-specific screens, and API client. |
| `StockNexusAPI/` | ASP.NET Core on .NET 10. Contains the REST controllers, application handlers, domain entities, and infrastructure for PostgreSQL, JWT, rate limiting, and Serilog. |
| `StockNexusAPI.UnitTests/` | xUnit tests for product registration, lookup, and deletion handlers. |

The browser sends a JWT bearer token with authenticated API requests. The API validates the token and enforces roles and request ownership.

The backend uses CQRS to separate write commands from read queries. Controllers dispatch both through MediatR, where FluentValidation checks request data before the handler runs. For example, `CreateRequestCommand` writes a pending request, while `GetManagerProductRequestsQuery` reads the assigned manager’s queue. Both use EF Core and the same PostgreSQL database.

```mermaid
flowchart LR
    Web["React frontend"] --> API["ASP.NET Core controllers"]
    API --> Pipeline["MediatR pipeline"]
    Pipeline --> Handlers["Command and query handlers"]
    Handlers --> Data["EF Core / Npgsql"]
    Data --> Database[("PostgreSQL")]
```

## Run locally

Install the .NET 10 SDK, the EF Core 10 CLI (`dotnet ef`), Node.js 24 with npm, and PostgreSQL. Run the following commands from the repository root unless a step changes directories.

### 1. Configure the API

Set these values with .NET user secrets for `StockNexusAPI` or environment variables. For environment variables, use double underscores in place of colons, such as `ConnectionStrings__DefaultConnection`.

| Configuration key | Value |
| --- | --- |
| `ConnectionStrings:DefaultConnection` | Connection string for the local PostgreSQL database. The database user needs permission to apply migrations. |
| `Jwt:Key` | A private signing key of at least 32 bytes. |
| `Jwt:Issuer` and `Jwt:Audience` | Issuer and audience identifiers for this environment. |
| `Jwt:ExpiresInMinutes` | Token lifetime in minutes, such as `60`. |

### 2. Run the API

```sh
dotnet dev-certs https --trust
dotnet ef database update --project StockNexusAPI
dotnet run --project StockNexusAPI --launch-profile https
```

The API listens at `https://localhost:8000`, with Swagger UI at `https://localhost:8000/swagger` in development.

On a fresh database, provision the first administrator in the `Users` table with the `Admin` role, a lowercase email address, and a BCrypt password hash. Use that account to create a manager. When creating an employee who needs to submit requests, enter the manager’s account ID, which the manager can find under **My account**.

### 3. Run the frontend

Open a second terminal at the repository root.

```sh
cd StockNexusWeb
npm ci
npm run dev
```

Open `http://localhost:3000`. Vite forwards `/api` requests to `https://localhost:8000`. Set `STOCKNEXUS_API_TARGET` if the API runs at a different origin.

## API endpoints

| Method and path | Access and purpose |
| --- | --- |
| `POST /api/login` | Public. Sign in and receive a JWT. |
| `GET /api/products` and `GET /api/products/{id}` | Any signed-in role. Browse the catalog or view a product. |
| `POST /api/products` and `DELETE /api/products/{id}` | Manager or Administrator. Add or delete products. |
| `POST /api/productRequests` and `GET /api/productRequests/employee` | Employee. Submit a request or list their own requests. |
| `GET /api/productRequests/manager` and `PUT /api/productRequests` | Manager. List assigned requests or review one assigned pending request. |
| `GET /api/productRequests/{id}` | View request details. The handler requires the requesting employee or assigned manager. |
| `POST /api/users` | Manager or Administrator. Create an employee or manager account. |
| `POST /api/users/admins` | Administrator. Create another administrator account. |

Catalog and request lists accept `pageNumber` and `pageSize`. Use `searchTerm` to search catalog descriptions and `statusFilter` to filter request lists by `Pending`, `Approved`, or `Denied`.

## Build and test

```sh
dotnet test StockNexusAPI/StockNexusAPI.slnx
cd StockNexusWeb
npm run lint
npm run build
```

The frontend production build is written to `StockNexusWeb/dist/`.
