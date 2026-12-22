exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json'
  };

  try {
    const reports = {
      totalSent: 0,
      totalOpened: 0,
      totalClicked: 0,
      totalBounced: 0,
      openRate: 0,
      clickRate: 0,
      bounceRate: 0,
      campaigns: []
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(reports)
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ message: 'Erro interno', details: error.message })
    };
  }
};
