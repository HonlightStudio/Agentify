FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY src/Agentify.Server/ ./Agentify.Server/
RUN dotnet publish Agentify.Server -c Release -o /out
FROM mcr.microsoft.com/dotnet/aspnet:11.0
WORKDIR /app
COPY --from=build /out/ .
ENV ASPNETCORE_HTTP_PORTS=5080
EXPOSE 5080
USER $APP_UID
ENTRYPOINT ["dotnet","Agentify.Server.dll"]
