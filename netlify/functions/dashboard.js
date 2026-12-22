exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json'
  };

  try {
    const dashboardData = {
      totalEmailsSent: 0,
      totalCampaigns: 0,
      totalContacts: 0,
      totalTemplates: 2,
      recentActivity: [],
      stats: {
        emailsSent: 0,
        emailsOpened: 0,
        emailsClicked: 0,
        bounceRate: 0
      }
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(dashboardData)
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ message: 'Erro interno', details: error.message })
    };
  }
};
