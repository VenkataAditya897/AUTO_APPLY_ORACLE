import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- MOCK DATABASE ---
  let userProfile = {
    firstName: 'John',
    lastName: 'Doe',
    email: 'user@example.com',
    phone: '+1 234 567 8900',
    location: 'San Francisco, CA',
    linkedinUrl: 'https://linkedin.com/in/johndoe',
    githubUrl: 'https://github.com/johndoe',
    skills: ['React', 'TypeScript', 'Node.js', 'AWS', 'Python'],
    resumeUrl: 'https://example.com/resume.pdf',
    experience: [
      { role: 'Senior Developer', company: 'Tech Corp', duration: '2021 - Present' },
      { role: 'Software Engineer', company: 'Startup Inc', duration: '2019 - 2021' }
    ]
  };

  let telegramStatus = {
    connected: false,
    username: null,
    active: false,
    channels: [
      { id: '1', name: 'Software Jobs Europe', subscribers: '12K' },
      { id: '2', name: 'React Developers', subscribers: '8K' }
    ]
  };

  const mockAnalytics = {
    dashboard: {
      totalJobs: 142,
      emails: { sent: 89, total: 112 },
      links: 12,
      forms: 8,
      phones: 3,
      linkedin: 23
    },
    emails: [
      { 
        id: '1', 
        receiver: 'hr@google.com', 
        subject: 'Application for Frontend Engineer - John Doe', 
        preview: 'I am writing to express my strong interest...',
        body: 'Dear Hiring Manager,\n\nI am writing to express my interest in the Frontend Engineer position at Google...',
        status: 'SENT', 
        hasAttachment: true,
        jobPost: 'Google is looking for a Frontend Engineer...',
        createdAt: new Date().toISOString()
      },
      { 
        id: '2', 
        receiver: 'recruiting@meta.com', 
        subject: 'Product Designer Application', 
        preview: 'With over 5 years of experience in UI/UX...',
        body: 'Hello,\n\nI saw your posting for a Product Designer...',
        status: 'PENDING', 
        hasAttachment: true,
        jobPost: 'Meta is hiring a Product Designer...',
        createdAt: new Date().toISOString()
      },
      { 
        id: '3', 
        receiver: 'hiring@netflix.com', 
        subject: 'Software Architect Inquiry', 
        preview: 'Regarding the architectural vacancy...',
        body: 'Hi there,\n\nI am interested in the Software Architect role...',
        status: 'FAILED', 
        hasAttachment: false,
        jobPost: 'Netflix is looking for a Software Architect...',
        createdAt: new Date().toISOString()
      }
    ],
    others: [
      { 
        id: '1', 
        type: 'LINK',
        source: 'LinkedIn', 
        content: 'Indeed', 
        status: 'COMPLETED',
        message: 'Successfully submitted the application form.',
        createdAt: new Date().toISOString() 
      },
      { 
        id: '2', 
        type: 'FORM',
        source: 'Indeed', 
        content: 'Glassdoor', 
        status: 'PENDING',
        message: 'Awaiting manual form submission.',
        createdAt: new Date().toISOString() 
      }
    ]
  };

  const mockAdminData = {
    stats: {
      totalRevenue: 48320,
      totalUsers: 1250,
      activeSubscriptions: 420,
      conversionRate: '33.6%'
    },
    users: [
      { id: '1', name: 'John Doe', email: 'john@example.com', plan: 'PRO', status: 'ACTIVE', joined: '2026-04-12', revenue: 399 },
      { id: '2', name: 'Jane Smith', email: 'jane@smith.com', plan: 'POWER', status: 'ACTIVE', joined: '2026-05-01', revenue: 799 },
      { id: '3', name: 'Mike Ross', email: 'mike@pearson.com', plan: 'FREE', status: 'INACTIVE', joined: '2026-05-10', revenue: 0 },
      { id: '4', name: 'Rachel Zane', email: 'rachel@zane.com', plan: 'PRO', status: 'ACTIVE', joined: '2026-03-22', revenue: 1197 },
    ]
  };

  // --- API ROUTES ---

  // Admin
  app.get('/api/admin/stats', (req, res) => {
    res.json(mockAdminData.stats);
  });

  app.get('/api/admin/users', (req, res) => {
    res.json(mockAdminData.users);
  });

  // Auth
  app.post('/api/auth/login', (req, res) => {
    const { email } = req.body;
    res.json({ token: 'mock-jwt-token', user: { id: '1', email, firstName: 'John', lastName: 'Doe', isOnboarded: true } });
  });

  app.post('/api/auth/register', (req, res) => {
    const { email, firstName, lastName } = req.body;
    res.json({ token: 'mock-jwt-token', user: { id: '1', email, firstName, lastName, isOnboarded: false } });
  });

  app.get('/api/auth/me', (req, res) => {
    res.json({ user: { id: '1', ...userProfile } });
  });

  app.get('/api/auth/google/status', (req, res) => {
    res.json({ connected: true, email: 'google-user@gmail.com' });
  });

  // Profile
  app.get('/api/profile', (req, res) => {
    res.json(userProfile);
  });

  app.post('/api/profile', (req, res) => {
    userProfile = { ...userProfile, ...req.body };
    res.json(userProfile);
  });

  // Analytics
  app.get('/api/analytics/dashboard', (req, res) => {
    res.json(mockAnalytics.dashboard);
  });

  app.get('/api/analytics/emails', (req, res) => {
    res.json({
      items: mockAnalytics.emails,
      total: mockAnalytics.emails.length
    });
  });

  app.get('/api/analytics/others', (req, res) => {
    res.json({
      items: mockAnalytics.others,
      total: mockAnalytics.others.length
    });
  });

  // Telegram
  app.get('/api/telegram/status', (req, res) => {
    res.json(telegramStatus);
  });

  app.get('/api/telegram/channels', (req, res) => {
    res.json(telegramStatus.channels);
  });

  app.post('/api/telegram/send-otp', (req, res) => {
    res.json({ success: true });
  });

  app.post('/api/telegram/verify', (req, res) => {
    telegramStatus.connected = true;
    telegramStatus.username = 'autoapply_user';
    res.json({ success: true });
  });

  app.post('/api/telegram/start', (req, res) => {
    telegramStatus.active = true;
    res.json({ success: true });
  });

  app.post('/api/telegram/stop', (req, res) => {
    telegramStatus.active = false;
    res.json({ success: true });
  });

  // Manual Input
  app.post('/api/manual/add', (req, res) => {
    res.json({ success: true, message: 'Job parsed and added successfully' });
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));

    // Explicitly handle /loginsuccess to ensure it is served by the frontend
    app.get('/loginsuccess', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });

    app.get('/gmailconnected', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });

    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
