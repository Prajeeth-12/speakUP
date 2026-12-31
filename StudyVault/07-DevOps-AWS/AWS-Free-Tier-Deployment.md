---
module: devops-aws
path: infra
keywords: aws, cloudfront, s3, alb, ec2, rds, ecr, codebuild, free-tier
---

# AWS Free Tier Production Deployment (★★★)

#module-devops #arch-hld

## Plain-Then-Tech Explanation

1. **Running two full production apps 24/7 for ~\$0/month on AWS Free Tier**
   * *Plain English*: Running separate cloud servers and databases for every project quickly eats up student credits (~\$33/month for Fargate plus a second database). By hosting both SpeakUP and LevelUP as separate Docker containers on one shared Free Tier server (different ports) and separate logical databases inside one shared Free Tier PostgreSQL instance, both apps stay live 24/7 at ~\$0/month while remaining cleanly isolated.
   * *Technical*: Account `582433957876` (`ap-south-1`, profile `levelup-new`) runs EC2 `i-02e3f969dd266bfaa` (`t3.micro` + `2.0 GiB` `/swapfile`) with `levelup-backend` on `:8000` and `speakup-backend` on `:8001` (`--env-file /etc/speakup.env`, `chmod 600`, `--restart unless-stopped`), sharing RDS `levelup-postgres` (`db.t4g.micro`, separate `speakup` DB). Paid ECS Fargate, 2nd RDS `speakup-db`, and Secrets Manager `speakup/prod` were torn down after zero-downtime ALB cutover.

2. **How custom domain `speakup.prajeeth.tech` hides port `8001` behind HTTPS**
   * *Plain English*: Visitors never type an IP address or `:8001`. Your domain provider points `speakup.prajeeth.tech` to AWS's global front desk, which checks your free SSL padlock certificate, serves the website from cloud storage, and quietly forwards API and live voice calls to port `8001` on your server.
   * *Technical*: Get.Tech / OrderBox DNS holds two `CNAME` records (`speakup → d110efsyfw17dl.cloudfront.net` and ACM DNS validation). CloudFront `E3CS50MTTACR5O` attaches `Aliases: ["speakup.prajeeth.tech"]` + `us-east-1` ACM cert `d1c98b5f-aee4-47ba-8411-d4cf492ddba4` (`TLSv1.2_2021`), serving `/*` from private S3 `speakup-frontend-582433957876` (OAC `EBDQD8CZM7JHP`) and routing `/auth/*`, `/interview/*`, `/resumes/*`, `/api/*`, `/health` to `speakup-alb` (`idle_timeout=3600s`) → `speakup-ec2-tg` (`i-02e3f969dd266bfaa:8001`).

3. **Cloud-native container builds without needing local Docker Desktop**
   * *Plain English*: Instead of burning laptop RAM and uploading huge 1 GB images over home Wi-Fi, we zip just the lightweight Python source code and let AWS build and store the container image inside its own data center in under two minutes.
   * *Technical*: AWS CodeBuild project `speakup-backend-build` (`aws/codebuild/standard:7.0`, `privilegedMode=true`, Free Tier 100 min/mo) pulls POSIX-zipped source from `s3://speakup-codebuild-582433957876/speakup-src.zip`, builds `Dockerfile.backend`, and pushes `:latest` + git SHA to ECR `582433957876.dkr.ecr.ap-south-1.amazonaws.com/speakup-backend` (lifecycle policy: keep last 5 images).

## Live AWS Inventory (`ap-south-1` · Account `582433957876`)

| Layer | Resource | Identifier / Config | Monthly Cost |
|---|---|---|---|
| **Custom Domain + SSL** | ACM (`us-east-1`) + OrderBox CNAME | `https://speakup.prajeeth.tech` (`d1c98b5f-...`) | **\$0** (Always Free) |
| **CDN + SPA Router** | CloudFront + OAC | `E3CS50MTTACR5O` (`d110efsyfw17dl.cloudfront.net`, OAC `EBDQD8CZM7JHP`) | **\$0** (Always Free 1 TB) |
| **Static Frontend** | Private S3 Bucket | `s3://speakup-frontend-582433957876` (Block Public Access ON) | **\$0** (Free Tier 5 GB) |
| **Load Balancer** | ALB + Target Group | `speakup-alb` (`idle_timeout=3600s`) → `speakup-ec2-tg` (`:8001`) | **\$0** (750h Free Tier) |
| **Compute** | EC2 `t3.micro` + Docker | `i-02e3f969dd266bfaa` (`172.31.3.143`, 2 GB swap, `speakup-backend:8001`) | **\$0** (Shared 750h Free Tier) |
| **Database** | RDS PostgreSQL 16 | `levelup-postgres` (`db.t4g.micro`, isolated `speakup` DB) | **\$0** (Shared 750h Free Tier) |
| **Build & Registry** | CodeBuild + ECR | `speakup-backend-build` → `speakup-backend:latest` | **\$0** (Always Free / Free Tier) |

## Security Group Chain

```text
Internet (0.0.0.0/0)
  |-- TCP 443 -> CloudFront (E3CS50MTTACR5O)
  |-- TCP 80/443 -> speakup-alb-sg (sg-052cb253f633dd471)
                       |-- TCP 8001 -> levelup-ec2-sg (sg-0e27cfa907003d750)
                                          |-- TCP 5432 -> levelup-rds-sg (sg-03ab67f8eed60fbfd)
```

## Key Files
| File | Role |
|---|---|
| `Dockerfile.backend` | Python 3.12-slim non-root container (`appuser`, `HEALTHCHECK`, `--ws-ping-interval 20`) |
| `.dockerignore` | Excludes `.env*`, `*.db`, `tests/`, `docs/`, `node_modules/` |
| `.env.production.example` | Clean template of all required production variables |
| `infra/ecs-task-definition.json` | Ready-to-use ECS Fargate template if scaling beyond 1 EC2 later |
| `scripts/deploy-aws.ps1` | Automated PowerShell deploy helper |

## Automated CI/CD Pipeline (`Prajeeth-12/speakUP`)
- **Repository:** `https://github.com/Prajeeth-12/speakUP` (renamed from `project-08`, GitHub Actions secrets `AWS_ACCESS_KEY_ID` & `AWS_SECRET_ACCESS_KEY` configured).
- **Workflow:** `.github/workflows/deploy.yml` (verified green on run `#52982399737`, `4m25s`):
  1. `frontend-checks` — `npm ci`, `tsc --noEmit`, `npm run build` (runs `verify-prod-bundle.mjs` zero-localhost guardrail)
  2. `backend-checks` — `ruff check backend/` + `pytest` smoke suite (`USE_MOCK_AUTH=true USE_MOCK_DB=true`)
  3. `deploy-frontend` — builds same-origin SPA (`VITE_API_BASE_URL=""`), syncs to `s3://speakup-frontend-582433957876`, invalidates CloudFront `E3CS50MTTACR5O`
  4. `deploy-backend` — builds `Dockerfile.backend`, pushes `582433957876.dkr.ecr.ap-south-1.amazonaws.com/speakup-backend:latest` (+ commit SHA), and rolls `speakup-backend` on EC2 `i-02e3f969dd266bfaa` via SSM (preserving both container env vars and `/app/backend/.env`, then verifying `/health`)

## Redeploying Updates (Automatic)
- Push or merge to `main` on **`Prajeeth-12/speakUP`** — GitHub Actions automatically tests, builds, deploys both frontend and backend, and verifies `/health`.
- Manual fallback script remains available in `scripts/deploy-aws.ps1` (supports `-AwsProfile levelup-new` and same-origin builds).

## Related Notes
- [[00-SpeakUP-MOC]]
- [[Quick-Reference]]
- [[System-Architecture]]
- [[Auth-and-Ownership]]
