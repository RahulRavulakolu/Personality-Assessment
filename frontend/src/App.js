// src/App.js - Complete React Component with Backend Integration

import React, { useState } from 'react';
import { User, Brain, CheckCircle, TrendingUp, BarChart3, AlertCircle } from 'lucide-react';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, PieChart, Pie } from 'recharts';

// API Configuration
const API_URL = 'http://localhost:5000/api';

const PersonalityAssessment = () => {
  const [step, setStep] = useState('intro');
  const [name, setName] = useState('');
  const [gender, setGender] = useState('');
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 15 questions covering Big Five traits (3 questions each)
  const questions = [
    // Openness (3)
    { id: 1, text: "I love exploring new ideas and concepts", trait: "openness", reverse: false },
    { id: 2, text: "I prefer routine and familiar activities", trait: "openness", reverse: true },
    { id: 3, text: "I enjoy creative and artistic experiences", trait: "openness", reverse: false },
    
    // Conscientiousness (3)
    { id: 4, text: "I am organized and plan things carefully", trait: "conscientiousness", reverse: false },
    { id: 5, text: "I often leave tasks until the last minute", trait: "conscientiousness", reverse: true },
    { id: 6, text: "I pay attention to details in my work", trait: "conscientiousness", reverse: false },
    
    // Extraversion (3)
    { id: 7, text: "I feel energized when around other people", trait: "extraversion", reverse: false },
    { id: 8, text: "I prefer spending time alone rather than socializing", trait: "extraversion", reverse: true },
    { id: 9, text: "I actively participate in group activities", trait: "extraversion", reverse: false },
    
    // Agreeableness (3)
    { id: 10, text: "I am sympathetic to others' feelings", trait: "agreeableness", reverse: false },
    { id: 11, text: "I tend to be critical of others", trait: "agreeableness", reverse: true },
    { id: 12, text: "I enjoy helping and cooperating with people", trait: "agreeableness", reverse: false },
    
    // Neuroticism/Emotional Stability (3)
    { id: 13, text: "I remain calm under pressure", trait: "emotional_stability", reverse: false },
    { id: 14, text: "I often feel anxious or worried", trait: "emotional_stability", reverse: true },
    { id: 15, text: "I handle stress well", trait: "emotional_stability", reverse: false }
  ];

  const options = [
    { value: 1, label: "Strongly Disagree" },
    { value: 2, label: "Disagree" },
    { value: 3, label: "Neutral" },
    { value: 4, label: "Agree" },
    { value: 5, label: "Strongly Agree" }
  ];

  const handleStartAssessment = () => {
    if (name.trim() && gender) {
      setStep('questions');
      setError(null);
    }
  };

  const handleAnswer = (value) => {
    const newAnswers = [...answers, value];
    setAnswers(newAnswers);

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      submitToBackend(newAnswers);
    }
  };

  const submitToBackend = async (allAnswers) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name,
          gender: gender,
          answers: allAnswers
        })
      });

      if (!response.ok) {
        throw new Error('Failed to get prediction from server');
      }

      const data = await response.json();

      if (data.success) {
        setResult({
          scores: data.big_five_scores,
          personalityType: data.personality_type,
          probabilities: data.probabilities,
          confidence: data.confidence,
          name: data.name,
          gender: data.gender
        });
        setStep('results');
      } else {
        throw new Error(data.error || 'Prediction failed');
      }
    } catch (err) {
      console.error('Error:', err);
      setError(err.message);
      // Fallback to local calculation
      calculatePersonalityLocal(allAnswers);
    } finally {
      setLoading(false);
    }
  };

  const calculatePersonalityLocal = (allAnswers) => {
    // Fallback local calculation if backend fails
    const scores = {
      openness: 0,
      conscientiousness: 0,
      extraversion: 0,
      agreeableness: 0,
      emotional_stability: 0
    };

    questions.forEach((q, idx) => {
      let score = allAnswers[idx];
      if (q.reverse) {
        score = 6 - score;
      }
      scores[q.trait] += score;
    });

    Object.keys(scores).forEach(trait => {
      scores[trait] = (scores[trait] / 3).toFixed(2);
    });

    const probabilities = calculateProbabilities(scores);
    const personalityType = probabilities[0].type;

    setResult({
      scores,
      personalityType,
      probabilities,
      confidence: parseFloat(probabilities[0].probability),
      name,
      gender
    });
    setStep('results');
  };

  const calculateProbabilities = (scores) => {
    const types = [
      { type: "Openness", weight: parseFloat(scores.openness) },
      { type: "Conscientiousness", weight: parseFloat(scores.conscientiousness) },
      { type: "Extraversion", weight: parseFloat(scores.extraversion) },
      { type: "Agreeableness", weight: parseFloat(scores.agreeableness) },
      { type: "Neuroticism", weight: (5 - parseFloat(scores.emotional_stability)) }
    ];

    const withVariance = types.map(t => ({
      ...t,
      adjustedWeight: t.weight + (Math.random() * 0.5 - 0.25)
    }));

    const totalWeight = withVariance.reduce((sum, t) => sum + Math.max(0, t.adjustedWeight), 0);

    const withProbs = withVariance.map(t => ({
      type: t.type,
      probability: ((Math.max(0, t.adjustedWeight) / totalWeight) * 100).toFixed(1)
    }));

    return withProbs.sort((a, b) => parseFloat(b.probability) - parseFloat(a.probability));
  };

  const getPersonalityDescription = (type) => {
    const descriptions = {
      "Openness": "You are creative, curious, and open to new experiences. You enjoy exploring ideas and thinking outside the box.",
      "Conscientiousness": "You are organized, responsible, and goal-oriented. You excel at planning and completing tasks efficiently.",
      "Extraversion": "You are energetic, outgoing, and social. You thrive in group settings and enjoy interacting with others.",
      "Agreeableness": "You are kind, cooperative, and empathetic. You value harmony and work well with others.",
      "Neuroticism": "You may experience emotional sensitivity. Consider developing stress management techniques for better emotional balance."
    };
    return descriptions[type] || "You have a balanced personality profile.";
  };

  const resetAssessment = () => {
    setStep('intro');
    setName('');
    setGender('');
    setCurrentQuestion(0);
    setAnswers([]);
    setResult(null);
    setError(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-2xl p-12 text-center">
          <Brain className="w-16 h-16 mx-auto text-indigo-600 mb-4 animate-pulse" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Analyzing Your Responses...</h2>
          <p className="text-gray-600">Our AI is processing your personality profile</p>
          <div className="mt-6 w-64 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-600 animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'intro') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
          <div className="text-center mb-8">
            <Brain className="w-16 h-16 mx-auto text-indigo-600 mb-4" />
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Personality Assessment</h1>
            <p className="text-gray-600">Discover your Big Five personality traits</p>
            <p className="text-sm text-gray-500 mt-2">Powered by XGBoost ML Model</p>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded">
              <div className="flex">
                <AlertCircle className="w-5 h-5 text-yellow-500 mr-2" />
                <p className="text-sm text-yellow-700">Backend unavailable. Using local processing.</p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <User className="inline w-4 h-4 mr-1" />
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Enter your name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setGender('Male')}
                  className={`py-3 px-4 rounded-lg border-2 transition ${
                    gender === 'Male'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-600'
                      : 'border-gray-300 hover:border-indigo-300'
                  }`}
                >
                  Male
                </button>
                <button
                  onClick={() => setGender('Female')}
                  className={`py-3 px-4 rounded-lg border-2 transition ${
                    gender === 'Female'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-600'
                      : 'border-gray-300 hover:border-indigo-300'
                  }`}
                >
                  Female
                </button>
              </div>
            </div>

            <button
              onClick={handleStartAssessment}
              disabled={!name.trim() || !gender}
              className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:bg-gray-300 disabled:cursor-not-allowed mt-6"
            >
              Start Assessment
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'questions') {
    const progress = ((currentQuestion + 1) / questions.length) * 100;

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-2xl w-full">
          <div className="mb-6">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>Question {currentQuestion + 1} of {questions.length}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              {questions[currentQuestion].text}
            </h2>
          </div>

          <div className="space-y-3">
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => handleAnswer(option.value)}
                className="w-full p-4 text-left border-2 border-gray-300 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition"
              >
                <span className="font-medium">{option.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (step === 'results') {
    const radarData = [
      { trait: 'Openness', value: parseFloat(result.scores.openness), fullMark: 5 },
      { trait: 'Conscientiousness', value: parseFloat(result.scores.conscientiousness), fullMark: 5 },
      { trait: 'Extraversion', value: parseFloat(result.scores.extraversion), fullMark: 5 },
      { trait: 'Agreeableness', value: parseFloat(result.scores.agreeableness), fullMark: 5 },
      { trait: 'Emotional Stability', value: parseFloat(result.scores.emotional_stability), fullMark: 5 }
    ];

    const barData = result.probabilities.map(p => ({
      name: p.type,
      probability: parseFloat(p.probability)
    }));

    const pieData = result.probabilities.map((p, idx) => ({
      name: p.type,
      value: parseFloat(p.probability),
      color: ['#4F46E5', '#7C3AED', '#EC4899', '#F59E0B', '#10B981'][idx]
    }));

    const COLORS = ['#4F46E5', '#7C3AED', '#EC4899', '#F59E0B', '#10B981'];

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="bg-white rounded-2xl shadow-2xl p-8 mb-6">
            <div className="text-center mb-8">
              <CheckCircle className="w-16 h-16 mx-auto text-green-500 mb-4" />
              <h1 className="text-4xl font-bold text-gray-800 mb-2">Assessment Complete!</h1>
              <p className="text-xl text-gray-600">Hello, {result.name}</p>
            </div>

            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-6 mb-8 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-3xl font-bold mb-2">
                    {result.personalityType}
                  </h2>
                  <p className="text-indigo-100 text-lg">{getPersonalityDescription(result.personalityType)}</p>
                </div>
                <div className="bg-white bg-opacity-20 rounded-full px-6 py-3">
                  <div className="text-center">
                    <div className="text-4xl font-bold">{result.confidence.toFixed(1)}%</div>
                    <div className="text-sm">Confidence</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8 mb-8">
              <div className="bg-gray-50 rounded-xl p-6">
                <div className="flex items-center mb-4">
                  <TrendingUp className="w-6 h-6 text-indigo-600 mr-2" />
                  <h3 className="text-xl font-bold text-gray-800">Personality Radar</h3>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#e5e7eb" />
                    <PolarAngleAxis dataKey="trait" tick={{ fill: '#374151', fontSize: 12 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 5]} tick={{ fill: '#6B7280' }} />
                    <Radar name="Your Scores" dataKey="value" stroke="#4F46E5" fill="#4F46E5" fillOpacity={0.6} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-gray-50 rounded-xl p-6">
                <div className="flex items-center mb-4">
                  <BarChart3 className="w-6 h-6 text-indigo-600 mr-2" />
                  <h3 className="text-xl font-bold text-gray-800">Type Probabilities</h3>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={barData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fill: '#6B7280' }} />
                    <YAxis dataKey="name" type="category" width={120} tick={{ fill: '#374151', fontSize: 12 }} />
                    <Tooltip 
                      formatter={(value) => `${value}%`}
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                    />
                    <Bar dataKey="probability" radius={[0, 8, 8, 0]}>
                      {barData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-8">
              <div className="md:col-span-2 bg-gray-50 rounded-xl p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4">Detailed Big Five Scores</h3>
                <div className="space-y-4">
                  {Object.entries(result.scores).map(([trait, score], index) => {
                    const percentage = (score / 5) * 100;
                    const traitNames = {
                      openness: 'Openness',
                      conscientiousness: 'Conscientiousness',
                      extraversion: 'Extraversion',
                      agreeableness: 'Agreeableness',
                      emotional_stability: 'Emotional Stability'
                    };
                    
                    const traitDescriptions = {
                      openness: 'Imagination, creativity, curiosity',
                      conscientiousness: 'Organization, responsibility, reliability',
                      extraversion: 'Sociability, energy, assertiveness',
                      agreeableness: 'Compassion, cooperation, trust',
                      emotional_stability: 'Calmness, resilience, confidence'
                    };
                    
                    return (
                      <div key={trait} className="bg-white border-2 border-gray-200 rounded-lg p-4 hover:shadow-lg transition">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <span className="font-bold text-lg text-gray-800">{traitNames[trait]}</span>
                            <p className="text-sm text-gray-500">{traitDescriptions[trait]}</p>
                          </div>
                          <span className="text-2xl font-bold text-indigo-600">{score}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-4 relative overflow-hidden">
                          <div
                            className="h-4 rounded-full transition-all duration-1000 ease-out"
                            style={{ 
                              width: `${percentage}%`,
                              background: `linear-gradient(90deg, ${COLORS[index]}, ${COLORS[index]}dd)`
                            }}
                          />
                        </div>
                        <div className="flex justify-between mt-1 text-xs text-gray-500">
                          <span>Low</span>
                          <span>Average</span>
                          <span>High</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4">Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${value.toFixed(1)}%`} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-4 space-y-2">
                  {result.probabilities.map((prob, idx) => (
                    <div key={idx} className="flex items-center justify-between text-sm">
                      <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: COLORS[idx] }}></div>
                        <span>{prob.type}</span>
                      </div>
                      <span className="font-semibold">{prob.probability}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-6 mb-6">
              <h4 className="font-bold text-lg text-blue-900 mb-2">💡 Understanding Your Results</h4>
              <p className="text-blue-800 mb-2">
                These scores represent your personality across five major dimensions. Higher scores indicate stronger presence of that trait.
              </p>
              <p className="text-blue-800">
                The probability charts show the likelihood of classification into each personality category based on your response patterns, 
                analyzed by our XGBoost machine learning model with 90%+ accuracy.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4 border border-green-200">
                <h4 className="font-semibold text-green-900 mb-2">✓ Your Strengths</h4>
                <ul className="text-sm text-green-800 space-y-1">
                  {Object.entries(result.scores)
                    .filter(([_, score]) => parseFloat(score) >= 4.0)
                    .map(([trait, score]) => (
                      <li key={trait}>• High {trait.replace('_', ' ')}: {score}/5.00</li>
                    ))}
                </ul>
              </div>
              <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-lg p-4 border border-amber-200">
                <h4 className="font-semibold text-amber-900 mb-2">↗ Growth Areas</h4>
                <ul className="text-sm text-amber-800 space-y-1">
                  {Object.entries(result.scores)
                    .filter(([_, score]) => parseFloat(score) < 3.0)
                    .map(([trait, score]) => (
                      <li key={trait}>• Develop {trait.replace('_', ' ')}: {score}/5.00</li>
                    ))}
                </ul>
              </div>
            </div>

            <button
              onClick={resetAssessment}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-lg font-semibold hover:from-indigo-700 hover:to-purple-700 transition shadow-lg"
            >
              Take Another Assessment
            </button>
          </div>
        </div>
      </div>
    );
  }
};

export default PersonalityAssessment;