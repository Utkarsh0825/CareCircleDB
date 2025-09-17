# Supabase Setup Instructions for Care Circle

## 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Sign up or log in to your account
3. Click "New Project"
4. Choose your organization
5. Enter project details:
   - **Name**: Care Circle
   - **Database Password**: Generate a strong password (save this!)
   - **Region**: Choose closest to your users (US East for USA)
6. Click "Create new project"
7. Wait for the project to be created (2-3 minutes)

## 2. Get Project Credentials

1. Go to **Settings** → **API** in your Supabase dashboard
2. Copy the following values:
   - **Project URL** (starts with `https://`)
   - **anon public** key (starts with `eyJ`)
   - **service_role** key (starts with `eyJ`)

## 3. Update Environment Variables

1. Open `.env.local` in your project root
2. Replace the placeholder values with your actual Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## 4. Set Up Database Schema

1. Go to **SQL Editor** in your Supabase dashboard
2. Copy the contents of `supabase/schema.sql`
3. Paste it into the SQL Editor
4. Click **Run** to execute the schema

## 5. Insert Sample Data

1. In the **SQL Editor**, copy the contents of `supabase/sample-data.sql`
2. Paste it into the SQL Editor
3. Click **Run** to insert sample data

## 6. Configure Authentication

1. Go to **Authentication** → **Settings** in your Supabase dashboard
2. Under **Site URL**, add: `http://localhost:3000`
3. Under **Redirect URLs**, add:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/dashboard`
4. Save the changes

## 7. Enable Email Notifications (Optional)

1. Go to **Authentication** → **Settings** → **SMTP Settings**
2. Configure your email provider (or use Supabase's built-in email)
3. For development, you can use the built-in email service

## 8. Set Up Storage (for avatars)

1. Go to **Storage** in your Supabase dashboard
2. Create a new bucket called `avatars`
3. Set it to **Public**
4. Configure the bucket policy to allow authenticated users to upload

## 9. Test the Setup

1. Start your development server:
   ```bash
   npm run dev
   ```
2. Go to `http://localhost:3000`
3. Try the demo flow:
   - Click "Join Circle"
   - Use invite code: `CARE-1234`
   - Sign up with any email/password
   - You should be redirected to the dashboard

## Sample Data Included

The sample data includes:
- **Circle**: "Care Circle" with invite code "CARE-1234"
- **Patient**: Sarah Johnson (sarah@example.com)
- **Caregivers**: Linda, Emma, Michael, Utkarsh
- **Sample tasks** for September 16, 2025
- **Sample chat messages** and patient updates
- **Sample gifts** and notifications

## Troubleshooting

### Common Issues:

1. **"Invalid invite code"**: Make sure you ran the sample data SQL
2. **Authentication errors**: Check your environment variables
3. **Database errors**: Verify the schema was created correctly
4. **CORS errors**: Check your Site URL and Redirect URLs

### Getting Help:

- Check the Supabase logs in the dashboard
- Verify your environment variables are correct
- Make sure all SQL scripts ran successfully
- Check the browser console for errors

## Next Steps

Once everything is working:
1. Test all features (join circle, dashboard, etc.)
2. Customize the sample data for your needs
3. Set up production environment variables
4. Deploy to Vercel or your preferred platform
