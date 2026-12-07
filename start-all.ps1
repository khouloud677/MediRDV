# Windows helper: starts infrastructure then every Spring service in its own terminal window.
# Prerequisite (once):  mvn clean install -DskipTests
$ErrorActionPreference = "Stop"
docker compose up -d
Start-Sleep 8
$services = "discovery-server","api-gateway","auth-service","doctor-service","appointment-service","notification-service","analytics-service"
foreach ($s in $services) {
  Start-Process powershell -ArgumentList "-NoExit","-Command","cd '$PWD'; mvn -pl $s spring-boot:run"
  if ($s -eq "discovery-server") { Start-Sleep 20 } else { Start-Sleep 6 }
}
Write-Host "Eureka: http://localhost:8761   Gateway: http://localhost:8080   Frontend: cd frontend; npm run dev"
