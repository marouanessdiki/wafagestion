/**
 * AI Service
 * Combines ML model outputs with LLM explanations
 * Supports OpenAI, Claude (Anthropic), or local models
 */

const mlService = require('./mlService');

/**
 * Generate AI insights using LLM API with ML model outputs
 * @param {Object} metricsData - Portfolio metrics and data
 * @param {Object} options - AI service options
 * @returns {Promise<string>} - AI-generated insights
 */
async function generateInsights(metricsData, options = {}) {
  const {
    provider = process.env.AI_PROVIDER || 'openai',
    model = process.env.AI_MODEL || 'gpt-3.5-turbo',
    apiKey = process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY,
    includeML = true, // Include ML model outputs
  } = options;

  if (!apiKey) {
    throw new Error('AI API key not configured. Please set OPENAI_API_KEY or ANTHROPIC_API_KEY environment variable.');
  }

  // Gather ML model outputs if available
  let mlData = null;
  if (includeML) {
    try {
      mlData = await gatherMLData(metricsData);
    } catch (error) {
      console.warn('ML data gathering failed, continuing without ML outputs:', error.message);
      // Continue without ML data
    }
  }

  const prompt = buildPrompt(metricsData, mlData);

  try {
    switch (provider.toLowerCase()) {
      case 'openai':
        return await callOpenAI(prompt, model, apiKey);
      case 'anthropic':
      case 'claude':
        return await callAnthropic(prompt, model, apiKey);
      default:
        throw new Error(`Unsupported AI provider: ${provider}`);
    }
  } catch (error) {
    console.error('AI service error:', error);
    throw new Error(`Failed to generate AI insights: ${error.message}`);
  }
}

/**
 * Gather ML model outputs for portfolio
 */
async function gatherMLData(metricsData) {
  const mlData = {
    forecasts: [],
    similarFunds: {},
    portfolioClassification: null,
  };

  try {
    // Get forecasts for key funds
    if (metricsData.portfolio && metricsData.portfolio.holdings) {
      const holdings = metricsData.portfolio.holdings;
      
      // Forecast top 3 holdings by weight
      const topHoldings = [...holdings]
        .sort((a, b) => (b.weight || 0) - (a.weight || 0))
        .slice(0, 3);

      for (const holding of topHoldings) {
        try {
          const forecast = await mlService.forecastFund(holding.id || holding.fundId, 20);
          if (forecast.success) {
            mlData.forecasts.push({
              fundId: holding.id || holding.fundId,
              fundName: holding.name || `Fund ${holding.id || holding.fundId}`,
              expectedReturn: forecast.expected_return,
              expectedVolatility: forecast.expected_volatility,
            });
          }
        } catch (error) {
          console.warn(`Failed to forecast fund ${holding.id || holding.fundId}:`, error.message);
        }
      }

      // Get similar funds for diversification suggestions
      for (const holding of topHoldings) {
        try {
          const similar = await mlService.getSimilarFunds(holding.id || holding.fundId, 3);
          if (similar.success && similar.similar_funds) {
            mlData.similarFunds[holding.id || holding.fundId] = similar.similar_funds;
          }
        } catch (error) {
          console.warn(`Failed to get similar funds for ${holding.id || holding.fundId}:`, error.message);
        }
      }

      // Classify portfolio style
      try {
        const classification = await mlService.classifyPortfolio(
          holdings.map(h => ({
            fundId: h.id || h.fundId,
            weight: h.weight || 0,
          })),
          metricsData.parameters?.riskFreeRate || 0.02
        );
        if (classification.success) {
          mlData.portfolioClassification = classification;
        }
      } catch (error) {
        console.warn('Failed to classify portfolio:', error.message);
      }
    }
  } catch (error) {
    console.warn('Error gathering ML data:', error.message);
  }

  return mlData;
}

/**
 * Build prompt for LLM based on metrics data and ML outputs
 */
function buildPrompt(metricsData, mlData = null) {
  const { metrics, portfolio, individualFunds, correlationMatrix } = metricsData;

  let prompt = `Vous êtes un analyste financier expert fournissant des insights d'analyse de portefeuille. Analysez les données suivantes et fournissez une analyse complète en français.

1. **Résumé de Performance**: Un aperçu de la performance du portefeuille
2. **Analyse des Risques**: Insights sur le profil de risque du portefeuille
3. **Suggestions d'Optimisation**: Recommandations pour améliorer l'allocation
4. **Explication**: Explication en langage naturel des métriques clés

Données du Portefeuille:
- Rendement Total: ${(metrics.totalReturn * 100).toFixed(2)}%
- Rendement Annualisé: ${(metrics.annualizedReturn * 100).toFixed(2)}%
- Volatilité Annualisée: ${(metrics.annualizedVolatility * 100).toFixed(2)}%
- Ratio de Sharpe: ${metrics.sharpeRatio.toFixed(3)}
- Drawdown Maximum: ${(metrics.maxDrawdown * 100).toFixed(2)}%

Composition du Portefeuille:
`;

  if (portfolio && portfolio.holdings) {
    portfolio.holdings.forEach((holding, index) => {
      prompt += `- ${holding.name || `Fonds ${holding.id}`}: ${(holding.weight * 100).toFixed(1)}%\n`;
    });
  }

  if (individualFunds && individualFunds.length > 0) {
    prompt += `\nPerformance Individuelle des Fonds:\n`;
    individualFunds.forEach((fund) => {
      prompt += `- ${fund.fundName}: Rendement ${(fund.annualizedReturn * 100).toFixed(2)}%, Volatilité ${(fund.annualizedVolatility * 100).toFixed(2)}%, Sharpe ${fund.sharpeRatio.toFixed(3)}\n`;
    });
  }

  if (correlationMatrix && correlationMatrix.matrix) {
    prompt += `\nCorrélations entre Fonds:\n`;
    prompt += `La matrice de corrélation montre les relations entre les fonds. Les valeurs vont de -1 (corrélation inverse) à 1 (corrélation parfaite).\n`;
  }

  // Add ML model outputs if available
  if (mlData) {
    prompt += `\n\n=== PRÉVISIONS ML (Modèles de Machine Learning) ===\n`;
    
    if (mlData.forecasts && mlData.forecasts.length > 0) {
      prompt += `\nPrévisions de Retour et Volatilité (20 prochains jours):\n`;
      mlData.forecasts.forEach((forecast) => {
        prompt += `- ${forecast.fundName}:\n`;
        prompt += `  * Rendement attendu: ${(forecast.expectedReturn * 100).toFixed(2)}%\n`;
        prompt += `  * Volatilité attendue: ${(forecast.expectedVolatility * 100).toFixed(2)}%\n`;
      });
    }

    if (mlData.portfolioClassification) {
      const classification = mlData.portfolioClassification;
      prompt += `\nClassification du Style de Risque:\n`;
      prompt += `- Style: ${classification.style}\n`;
      prompt += `- Confiance: ${(classification.confidence * 100).toFixed(0)}%\n`;
    }

    if (mlData.similarFunds && Object.keys(mlData.similarFunds).length > 0) {
      prompt += `\nFonds Similaires pour Diversification:\n`;
      for (const [fundId, similar] of Object.entries(mlData.similarFunds)) {
        if (similar && similar.length > 0) {
          prompt += `- Alternatives au Fonds ${fundId}:\n`;
          similar.forEach((fund) => {
            prompt += `  * ${fund.name}: Rendement ${(fund.mean_return_annual * 100).toFixed(2)}%, Volatilité ${(fund.volatility_annual * 100).toFixed(2)}%\n`;
          });
        }
      }
    }

    prompt += `\nUtilisez ces prévisions ML pour enrichir votre analyse. Mentionnez si les prévisions indiquent des risques accrus ou des opportunités.\n`;
  }

  prompt += `\n\nFournissez une analyse complète avec des insights actionnables. Utilisez un langage clair et professionnel adapté aux gestionnaires de portefeuille. Intégrez les prévisions ML dans votre analyse quand elles sont disponibles.`;

  return prompt;
}

/**
 * Call OpenAI API
 */
async function callOpenAI(prompt, model, apiKey) {
  const axios = require('axios');

  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: model,
      messages: [
        {
          role: 'system',
          content: 'You are an expert financial analyst specializing in portfolio analysis and risk management. Provide clear, actionable insights.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 1500,
    },
    {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    }
  );

  return response.data.choices[0].message.content;
}

/**
 * Call Anthropic (Claude) API
 */
async function callAnthropic(prompt, model, apiKey) {
  const axios = require('axios');
  
  // Default to Claude 3 Haiku if model not specified
  const claudeModel = model || 'claude-3-haiku-20240307';

  const response = await axios.post(
    'https://api.anthropic.com/v1/messages',
    {
      model: claudeModel,
      max_tokens: 1500,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    },
    {
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
    }
  );

  return response.data.content[0].text;
}


/**
 * Build prompt for allocation suggestions with ML data
 */
function buildAllocationPrompt(metricsData, mlData = null) {
  const { metrics, portfolio, individualFunds } = metricsData;

  let prompt = `En tant que conseiller financier, analysez ce portefeuille et suggérez une stratégie d'allocation optimisée.

Portefeuille Actuel:
`;

  if (portfolio && portfolio.holdings) {
    portfolio.holdings.forEach((holding) => {
      prompt += `- ${holding.name || `Fonds ${holding.id}`}: ${(holding.weight * 100).toFixed(1)}%\n`;
    });
  }

  if (individualFunds && individualFunds.length > 0) {
    prompt += `\nMétriques de Performance des Fonds:\n`;
    individualFunds.forEach((fund) => {
      prompt += `- ${fund.fundName}:\n`;
      prompt += `  * Rendement: ${(fund.annualizedReturn * 100).toFixed(2)}%\n`;
      prompt += `  * Volatilité: ${(fund.annualizedVolatility * 100).toFixed(2)}%\n`;
      prompt += `  * Ratio de Sharpe: ${fund.sharpeRatio.toFixed(3)}\n`;
      prompt += `  * Poids Actuel: ${(fund.weight * 100).toFixed(1)}%\n\n`;
    });
  }

  prompt += `\nMétriques du Portefeuille Actuel:
- Rendement Annualisé: ${(metrics.annualizedReturn * 100).toFixed(2)}%
- Volatilité: ${(metrics.annualizedVolatility * 100).toFixed(2)}%
- Ratio de Sharpe: ${metrics.sharpeRatio.toFixed(3)}

`;

  // Add ML forecasts if available
  if (mlData && mlData.forecasts && mlData.forecasts.length > 0) {
    prompt += `Prévisions ML (20 prochains jours):\n`;
    mlData.forecasts.forEach((forecast) => {
      prompt += `- ${forecast.fundName}: Rendement attendu ${(forecast.expectedReturn * 100).toFixed(2)}%, Volatilité attendue ${(forecast.expectedVolatility * 100).toFixed(2)}%\n`;
    });
    prompt += `\n`;
  }

  prompt += `Basé sur ces métriques et prévisions, suggérez:
1. Pourcentages d'allocation recommandés pour chaque fonds
2. Justification des changements d'allocation
3. Amélioration attendue des rendements ajustés au risque

Fournissez des pourcentages de poids spécifiques qui totalisent 100%.`;

  return prompt;
}

/**
 * Generate optimized allocation suggestion with ML data
 */
async function generateAllocationSuggestion(metricsData, options = {}) {
  const {
    provider = process.env.AI_PROVIDER || 'openai',
    model = process.env.AI_MODEL || 'gpt-3.5-turbo',
    apiKey = process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY,
    includeML = true,
  } = options;

  if (!apiKey) {
    throw new Error('AI API key not configured.');
  }

  // Gather ML data if available
  let mlData = null;
  if (includeML) {
    try {
      mlData = await gatherMLData(metricsData);
    } catch (error) {
      console.warn('ML data gathering failed for allocation suggestion:', error.message);
    }
  }

  const prompt = buildAllocationPrompt(metricsData, mlData);

  try {
    switch (provider.toLowerCase()) {
      case 'openai':
        return await callOpenAI(prompt, model, apiKey);
      case 'anthropic':
      case 'claude':
        return await callAnthropic(prompt, model, apiKey);
      default:
        throw new Error(`Unsupported AI provider: ${provider}`);
    }
  } catch (error) {
    console.error('AI allocation suggestion error:', error);
    throw new Error(`Failed to generate allocation suggestions: ${error.message}`);
  }
}

module.exports = {
  generateInsights,
  generateAllocationSuggestion,
};

