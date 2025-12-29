import React, { useState, useEffect } from 'react';
import {
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
} from '@mui/material';
import {
  Business as BusinessIcon,
  Assignment as AssignmentIcon,
  Task as TaskIcon,
  AccessTime as AccessTimeIcon,
} from '@mui/icons-material';
import api from '../utils/api';

function Dashboard() {
  const [stats, setStats] = useState({
    clients: 0,
    projects: 0,
    tasks: 0,
    timelogs: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [clientsRes, projectsRes, tasksRes, timelogsRes] = await Promise.all([
        api.get('/clients'),
        api.get('/projects'),
        api.get('/tasks'),
        api.get('/timelogs'),
      ]);

      setStats({
        clients: clientsRes.data.length,
        projects: projectsRes.data.length,
        tasks: tasksRes.data.length,
        timelogs: timelogsRes.data.length,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: 'Clients', value: stats.clients, icon: <BusinessIcon />, color: '#1976d2' },
    { title: 'Projects', value: stats.projects, icon: <AssignmentIcon />, color: '#2e7d32' },
    { title: 'Tasks', value: stats.tasks, icon: <TaskIcon />, color: '#ed6c02' },
    { title: 'Time Logs', value: stats.timelogs, icon: <AccessTimeIcon />, color: '#9c27b0' },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      <Grid container spacing={3} sx={{ mt: 2 }}>
        {statCards.map((card) => (
          <Grid item xs={12} sm={6} md={3} key={card.title}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Box
                    sx={{
                      backgroundColor: card.color,
                      color: 'white',
                      borderRadius: '50%',
                      p: 1.5,
                      mr: 2,
                    }}
                  >
                    {card.icon}
                  </Box>
                  <Box>
                    <Typography variant="h4">{card.value}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {card.title}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}

export default Dashboard;

