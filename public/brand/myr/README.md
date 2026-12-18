# MYR dashboard logo assets

Place the supplied, approved MYR logo files in this directory using these names:

- `professional.png`
- `enterprise.png`
- `organization-admin.png`
- `hr-admin.png`

The dashboard resolves a role-specific logo first (`org_admin` or `hr_manager`), then the subscription plan logo. Set the matching public web environment variable to the asset path, for example `NEXT_PUBLIC_MYR_PROFESSIONAL_LOGO_PATH=/brand/myr/professional.png`. Other variables are `NEXT_PUBLIC_MYR_ENTERPRISE_LOGO_PATH`, `NEXT_PUBLIC_MYR_ORG_ADMIN_LOGO_PATH`, and `NEXT_PUBLIC_MYR_HR_ADMIN_LOGO_PATH`.

No approved MYR artwork is included in this repository. The application uses the centrally configured Suryatech Industries organization logo until an approved MYR logo is provided.
