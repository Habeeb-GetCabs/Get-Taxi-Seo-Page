# Cloud Run API setup

The site remains on GitHub Pages. The Express service runs on Cloud Run and uses Firestore for persistent click telemetry. GitHub Pages telemetry stays disabled until the API URL is supplied as a repository variable.

## Google Cloud setup

1. Choose a Google Cloud project with billing enabled and enable Cloud Run, Cloud Build, Artifact Registry, Firestore, and Secret Manager APIs.
2. Create a Firestore database in Native mode.
3. Create Firestore TTL policies on the `expireAt` fields in `clickLogs` (90-day expiry) and `pendingClickUpdates` (24-hour expiry).
4. Create the Firestore composite index (or deploy the equivalent definition in `firestore.indexes.json`):

```powershell
gcloud firestore indexes composite create --project YOUR_PROJECT_ID --collection-group=clickLogs --query-scope=collection --field-config=field-path=ip,order=ascending --field-config=field-path=timestamp,order=descending
```

Wait for the index to finish building before using the repeat-visit query.
5. Create or select a user-managed runtime service account and grant it `roles/datastore.user` on the project.
6. Create two Secret Manager secrets, `gtk-admin-username` and `gtk-admin-password`. Use a long, unique password. Grant the Cloud Run runtime service account `roles/secretmanager.secretAccessor` on both secrets.
7. Deploy from this repository:

```powershell
gcloud run deploy get-taxi-api --source . --region asia-south1 --allow-unauthenticated --service-account YOUR_RUNTIME_SERVICE_ACCOUNT --set-env-vars "^~^SECURITY_ALLOWED_ORIGINS=https://gettaxikovai.in,https://www.gettaxikovai.in" --update-secrets "ADMIN_USERNAME=gtk-admin-username:latest,ADMIN_PASSWORD=gtk-admin-password:latest"
```

If the AI assistant endpoint is required, store `GEMINI_API_KEY` in Secret Manager and add it to `--update-secrets`. The public telemetry endpoints need an unauthenticated Cloud Run service; dashboard HTML, log reads, and log deletion are protected by the application-level Basic Authentication credentials.

The runtime service account accesses Firestore through Application Default Credentials. Do not add a service-account key file to the repository.

Enable the Firestore TTL policy with:

```powershell
gcloud firestore fields ttls update expireAt --collection-group=clickLogs --enable-ttl
gcloud firestore fields ttls update expireAt --collection-group=pendingClickUpdates --enable-ttl
```

## Enable telemetry on GitHub Pages

After deploying, first publish the updated Pages site while `GTK_SECURITY_API_BASE_URL` is still unset, so the privacy notice is live while telemetry remains disabled. Then copy the Cloud Run service URL and add a repository Actions variable named `GTK_SECURITY_API_BASE_URL` with that URL (for example, `https://get-taxi-api-xxxxx-uc.a.run.app`), and run the Pages workflow again. Without this variable, the static site does not send telemetry. The dashboard is served only by Cloud Run at `/admin-security.html`; the Pages workflow removes its copy from the public artifact.

Open the Cloud Run dashboard URL over HTTPS and enter the username and password stored in Secret Manager when prompted by the browser.

## Data and privacy

Click records are stored in the Firestore `clickLogs` collection with a 90-day expiry. Short-lived interaction updates that arrive before the initial click record are held in `pendingClickUpdates` for up to 24 hours. Both TTL policies must be enabled for automatic deletion. The client no longer requests precise device geolocation. IP addresses and advertising click IDs are still collected by the public telemetry endpoint; disclose this collection in the site's privacy notice before enabling the API URL.
