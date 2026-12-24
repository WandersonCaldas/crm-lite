# syntax=docker/dockerfile:1
FROM node:24-alpine AS web
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
COPY backend/Directory.Build.props ./
COPY backend/CrmLite.Api/CrmLite.Api.csproj CrmLite.Api/
RUN dotnet restore CrmLite.Api
COPY backend/CrmLite.Api/ CrmLite.Api/
RUN dotnet publish CrmLite.Api -c Release -o /out --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api /out ./
COPY --from=web /src/dist ./wwwroot
RUN mkdir -p /data/keys && chown -R $APP_UID /data
USER $APP_UID
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "CrmLite.Api.dll"]
