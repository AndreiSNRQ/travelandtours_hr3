import axios from 'axios';

// Use environment variable in production, fallback to localhost in development
const AI_API_URL = import.meta.env.VITE_AI_SERVICE_URL || 'http://localhost:5001';

class AIAttendanceService {
  constructor() {
    this.api = axios.create({
      baseURL: AI_API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  // Check if AI service is running
  async checkHealth() {
    try {
      const response = await this.api.get('/api/health');
      return response.data;
    } catch (error) {
      console.error('AI Service not available:', error);
      return { status: 'unavailable', message: 'AI service not running' };
    }
  }

  // Load real data from backend API
  async loadRealData(employeeCode = null) {
    try {
      const payload = employeeCode ? { employee_code: employeeCode } : {};
      const response = await this.api.post('/api/load-real-data', payload);
      return response.data;
    } catch (error) {
      console.error('Error loading real data:', error);
      throw error;
    }
  }

  // Generate sample data (for testing)
  async generateSampleData(numEmployees = 50, months = 24) {
    try {
      const response = await this.api.post('/api/generate-sample-data', {
        num_employees: numEmployees,
        months: months
      });
      return response.data;
    } catch (error) {
      console.error('Error generating sample data:', error);
      throw error;
    }
  }

  // Train the AI model
  async trainModel(epochs = 100) {
    try {
      const response = await this.api.post('/api/train-model', {
        epochs: epochs
      });
      return response.data;
    } catch (error) {
      console.error('Error training model:', error);
      throw error;
    }
  }

  // Get specific month report
  async getMonthlyReport(month, year) {
    try {
      const response = await this.api.get(`/api/monthly-report/${month}/${year}`);
      return response.data;
    } catch (error) {
      console.error('Error getting monthly report:', error);
      throw error;
    }
  }

  // Get current month report
  async getCurrentMonthReport() {
    try {
      const response = await this.api.get('/api/current-month-report');
      return response.data;
    } catch (error) {
      console.error('Error getting current month report:', error);
      throw error;
    }
  }

  // Get previous month report
  async getPreviousMonthReport() {
    try {
      const response = await this.api.get('/api/previous-month-report');
      return response.data;
    } catch (error) {
      console.error('Error getting previous month report:', error);
      throw error;
    }
  }

  // Get year-to-date report
  async getYearToDateReport(year) {
    try {
      const response = await this.api.get(`/api/year-to-date-report/${year}`);
      return response.data;
    } catch (error) {
      console.error('Error getting year-to-date report:', error);
      throw error;
    }
  }

  // Get department analysis
  async getDepartmentAnalysis(department) {
    try {
      const response = await this.api.get(`/api/department-analysis/${encodeURIComponent(department)}`);
      return response.data;
    } catch (error) {
      console.error('Error getting department analysis:', error);
      throw error;
    }
  }

  // Predict future trends
  async predictTrends(days = 30) {
    try {
      const response = await this.api.get(`/api/predict-trends/${days}`);
      return response.data;
    } catch (error) {
      console.error('Error predicting trends:', error);
      throw error;
    }
  }

  // Export report as text
  async exportReport(month, year) {
    try {
      const response = await this.api.get(`/api/export-report/${month}/${year}`, {
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error('Error exporting report:', error);
      throw error;
    }
  }
}

export default new AIAttendanceService();