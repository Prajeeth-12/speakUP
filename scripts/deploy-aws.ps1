<#
.SYNOPSIS
    Repeatable AWS deployment helper for SpeakUP (Backend -> ECR/ECS Fargate, Frontend -> S3/CloudFront).

.EXAMPLE
    .\scripts\deploy-aws.ps1 `
        -AwsRegion "ap-south-1" `
        -AwsAccountId "123456789012" `
        -EcrRepo "speakup-backend" `
        -EcsCluster "speakup-cluster" `
        -EcsService "speakup-backend-svc" `
        -S3Bucket "speakup-frontend-prod" `
        -CloudFrontDistributionId "E1234567890ABC" `
        -ApiBaseUrl "https://api.yourdomain.com"
#>

param(
    [Parameter(Mandatory = $true)][string]$AwsRegion,
    [Parameter(Mandatory = $true)][string]$AwsAccountId,
    [string]$EcrRepo = "speakup-backend",
    [string]$EcsCluster = "speakup-cluster",
    [string]$EcsService = "speakup-backend-svc",
    [string]$S3Bucket = "",
    [string]$CloudFrontDistributionId = "",
    [string]$ApiBaseUrl = "",
    [string]$AwsProfile = "",
    [switch]$SkipBackend,
    [switch]$SkipFrontend
)

$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$EcrUri = "$AwsAccountId.dkr.ecr.$AwsRegion.amazonaws.com/$EcrRepo"
$GitSha = (git -C $RepoRoot rev-parse --short HEAD).Trim()

Write-Host "=== SpeakUP AWS Deploy (commit: $GitSha, region: $AwsRegion) ===" -ForegroundColor Cyan

if (-not $SkipBackend) {
    Write-Host "`n[1/3] Authenticating Docker with Amazon ECR..." -ForegroundColor Yellow
    aws ecr get-login-password --region $AwsRegion | docker login --username AWS --password-stdin "$AwsAccountId.dkr.ecr.$AwsRegion.amazonaws.com"
    if ($LASTEXITCODE -ne 0) { throw "ECR login failed" }

    Write-Host "[2/3] Building & pushing backend Docker image ($EcrUri`:$GitSha)..." -ForegroundColor Yellow
    docker build -f (Join-Path $RepoRoot "Dockerfile.backend") -t "${EcrUri}:${GitSha}" -t "${EcrUri}:latest" $RepoRoot
    if ($LASTEXITCODE -ne 0) { throw "Docker build failed" }

    docker push "${EcrUri}:${GitSha}"
    docker push "${EcrUri}:latest"
    if ($LASTEXITCODE -ne 0) { throw "Docker push failed" }

    Write-Host "[3/3] Triggering ECS Fargate rolling deployment..." -ForegroundColor Yellow
    aws ecs update-service --region $AwsRegion --cluster $EcsCluster --service $EcsService --force-new-deployment | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "ECS update-service failed" }
    Write-Host "ECS deployment triggered cleanly." -ForegroundColor Green
}

if (-not $SkipFrontend) {
    if (-not $S3Bucket) {
        Write-Host "`nSkipping frontend deploy (pass -S3Bucket to deploy SPA)." -ForegroundColor DarkYellow
    } else {
        $effectiveLabel = if ($ApiBaseUrl) { $ApiBaseUrl } else { "(same-origin)" }
        Write-Host "`n[Frontend] Building Vite SPA with VITE_API_BASE_URL=$effectiveLabel..." -ForegroundColor Yellow
        Push-Location (Join-Path $RepoRoot "frontend")
        try {
            $env:VITE_API_BASE_URL = $ApiBaseUrl
            $env:VITE_API_WS_URL = ""
            npm run build
            if ($LASTEXITCODE -ne 0) { throw "Frontend build failed" }
        } finally {
            Pop-Location
        }

        $profileArgs = @()
        if ($AwsProfile) { $profileArgs = @("--profile", $AwsProfile) }

        Write-Host "[Frontend] Syncing dist/ to s3://$S3Bucket ..." -ForegroundColor Yellow
        aws s3 sync (Join-Path $RepoRoot "frontend\dist") "s3://$S3Bucket" --delete --cache-control "public,max-age=31536000,immutable" --exclude "index.html" @profileArgs
        aws s3 cp (Join-Path $RepoRoot "frontend\dist\index.html") "s3://$S3Bucket/index.html" --cache-control "no-cache,no-store,must-revalidate" @profileArgs

        if ($CloudFrontDistributionId) {
            Write-Host "[Frontend] Invalidating CloudFront distribution $CloudFrontDistributionId ..." -ForegroundColor Yellow
            aws cloudfront create-invalidation --distribution-id $CloudFrontDistributionId --paths "/*" @profileArgs | Out-Null
        }
        Write-Host "Frontend deployed cleanly." -ForegroundColor Green
    }
}

Write-Host "`n=== Deploy complete ===" -ForegroundColor Cyan
