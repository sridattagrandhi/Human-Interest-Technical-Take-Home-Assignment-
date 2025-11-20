import React, { useState, useEffect } from 'react';
import { DollarSign, Percent, TrendingUp, Calendar, PiggyBank, Edit2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const API_BASE_URL = 'http://localhost:3001/api';
const USER_ID = 1;

export default function App() {
  const [contributionType, setContributionType] = useState('percentage');
  const [contributionValue, setContributionValue] = useState(5);
  const [isLoading, setIsLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [userData, setUserData] = useState(null);
  const [ytdTotal, setYtdTotal] = useState(0);
  
  // Editable user fields
  const [age, setAge] = useState(30);
  const [salary, setSalary] = useState(75000);
  const [isEditingAge, setIsEditingAge] = useState(false);
  const [isEditingSalary, setIsEditingSalary] = useState(false);

  // Load user data and current contribution settings on mount
  useEffect(() => {
    loadUserData();
    loadContributionSettings();
    loadYTDTotal();
  }, []);

  const loadUserData = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/user/${USER_ID}`);
      const data = await response.json();
      setUserData(data);
      setAge(data.age);
      setSalary(data.salary);
    } catch (error) {
      console.error('Error loading user data:', error);
      setUserData({
        age: 30,
        salary: 75000,
        name: 'John Doe'
      });
    }
  };

  const loadContributionSettings = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/contributions/${USER_ID}`);
      const data = await response.json();
      if (data.contribution_type) {
        setContributionType(data.contribution_type);
        setContributionValue(data.contribution_value);
      }
    } catch (error) {
      console.error('Error loading contribution settings:', error);
    }
  };

  const loadYTDTotal = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/contributions/${USER_ID}/ytd`);
      const data = await response.json();
      setYtdTotal(data.ytd_total || 0);
    } catch (error) {
      console.error('Error loading YTD total:', error);
      setYtdTotal(3750);
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    setSaveSuccess(false);
    
    try {
      const response = await fetch(`${API_BASE_URL}/contributions/${USER_ID}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contribution_type: contributionType,
          contribution_value: contributionValue
        })
      });

      if (response.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      } else {
        console.error('Failed to save contribution');
      }
    } catch (error) {
      console.error('Error saving contribution:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!userData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  const paychecksPerYear = 26;
  const retirementAge = 65;
  const yearsToRetirement = retirementAge - age;
  const assumedReturn = 0.07;
  const employerMatchRate = 0.5;

  const calculatePerPaycheck = () => {
    if (contributionType === 'percentage') {
      return (salary * (contributionValue / 100)) / paychecksPerYear;
    }
    return contributionValue;
  };

  const calculateAnnualContribution = () => {
    return calculatePerPaycheck() * paychecksPerYear;
  };

  const calculateEmployerMatch = () => {
    const employeeContribution = calculateAnnualContribution();
    const maxMatchContribution = salary * 0.06;
    return Math.min(employeeContribution, maxMatchContribution) * employerMatchRate;
  };

  const calculateFutureValue = () => {
    const monthlyContribution = (calculateAnnualContribution() + calculateEmployerMatch()) / 12;
    const monthlyRate = assumedReturn / 12;
    const months = yearsToRetirement * 12;
    
    const fv = monthlyContribution * (Math.pow(1 + monthlyRate, months) - 1) / monthlyRate;
    return fv;
  };

  // Calculate impact of incremental increase (dynamic based on contribution type)
  // Calculate impact of incremental increase (Always 1% now)
  const calculateIncrementalImpact = () => {
    const currentFV = calculateFutureValue();
    
    // Always calculate based on 1% of salary
    const incrementalPerPaycheck = (salary * 0.01) / paychecksPerYear;
    const incrementalAnnual = incrementalPerPaycheck * paychecksPerYear;
    const incrementalLabel = '1%';
    
    const incrementalMatch = Math.min(incrementalAnnual, salary * 0.06) * employerMatchRate;
    const incrementalMonthly = (incrementalAnnual + incrementalMatch) / 12;
    
    const monthlyRate = assumedReturn / 12;
    const months = yearsToRetirement * 12;
    const incrementalFV = incrementalMonthly * (Math.pow(1 + monthlyRate, months) - 1) / monthlyRate;
    
    return {
      futureValue: currentFV + incrementalFV,
      perPaycheck: incrementalPerPaycheck,
      perYear: incrementalAnnual,
      label: incrementalLabel
    };
  };

  const generateProjectionData = () => {
    const data = [];
    const monthlyContribution = (calculateAnnualContribution() + calculateEmployerMatch()) / 12;
    const monthlyRate = assumedReturn / 12;
    
    for (let year = 0; year <= yearsToRetirement; year += 5) {
      const months = year * 12;
      let balance = 0;
      
      if (months > 0) {
        balance = monthlyContribution * (Math.pow(1 + monthlyRate, months) - 1) / monthlyRate;
      }
      
      data.push({
        age: age + year,
        balance: Math.round(balance)
      });
    }
    
    return data;
  };

  // Format large numbers (millions, billions)
  const formatLargeNumber = (value) => {
    if (value >= 1000000000) {
      return `$${(value / 1000000000).toFixed(1)}B`;
    } else if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}k`;
    }
    return `$${value}`;
  };

  const projectionData = generateProjectionData();
  const futureValue = calculateFutureValue();
  const incrementalData = calculateIncrementalImpact();
  const incrementalImpact = incrementalData.futureValue - futureValue;
  const perPaycheck = calculatePerPaycheck();
  const annualContribution = calculateAnnualContribution();
  const employerMatch = calculateEmployerMatch();

  // Calculate projected full year based on current settings
  const projectedFullYear = annualContribution;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-center gap-3 mb-2">
            <PiggyBank className="w-8 h-8 text-indigo-600" />
            <h1 className="text-3xl font-bold text-gray-800">401(k) Contribution Manager</h1>
          </div>
          <p className="text-gray-600">Manage your retirement savings and see your future impact</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - YTD Stats */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <Calendar className="w-5 h-5 text-indigo-600" />
                <h2 className="text-lg font-semibold text-gray-800">Year-to-Date</h2>
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600">Total Contributions (YTD)</p>
                  <p className="text-2xl font-bold text-indigo-600">
                    ${ytdTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    You've contributed so far this year
                  </p>
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <p className="text-xs text-gray-600 mb-1">Projected Full Year Total</p>
                    <p className="text-lg font-semibold text-indigo-600">
                      ${projectedFullYear.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </p>
                    <p className="text-xs text-gray-500">Based on your current rate</p>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm text-gray-600">Annual Salary</p>
                    <button
                      onClick={() => setIsEditingSalary(!isEditingSalary)}
                      className="text-indigo-600 hover:text-indigo-700"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                  {isEditingSalary ? (
                    <input
                      type="number"
                      value={salary}
                      onChange={(e) => setSalary(Number(e.target.value))}
                      onBlur={() => setIsEditingSalary(false)}
                      className="w-full px-3 py-2 text-xl font-semibold border border-indigo-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      autoFocus
                    />
                  ) : (
                    <p className="text-xl font-semibold text-gray-800">
                      ${salary.toLocaleString()}
                    </p>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm text-gray-600">Current Age</p>
                    <button
                      onClick={() => setIsEditingAge(!isEditingAge)}
                      className="text-indigo-600 hover:text-indigo-700"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                  {isEditingAge ? (
                    <input
                      type="number"
                      value={age}
                      onChange={(e) => setAge(Number(e.target.value))}
                      onBlur={() => setIsEditingAge(false)}
                      className="w-full px-3 py-2 text-xl font-semibold border border-indigo-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                      autoFocus
                      min="18"
                      max="64"
                    />
                  ) : (
                    <p className="text-xl font-semibold text-gray-800">{age} years</p>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">With Your New Rate</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Per Paycheck</span>
                  <span className="font-semibold text-gray-800">
                    ${perPaycheck.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Annual Total</span>
                  <span className="font-semibold text-gray-800">
                    ${annualContribution.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Employer Match</span>
                  <span className="font-semibold text-green-600">
                    ${employerMatch.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="border-t pt-3 flex justify-between items-center">
                  <span className="text-sm font-semibold text-gray-700">Total Annual</span>
                  <span className="font-bold text-indigo-600">
                    ${(annualContribution + employerMatch).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-6">Set Your Contribution</h2>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Contribution Type
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => {
                      setContributionType('percentage');
                      if (contributionValue > 20) setContributionValue(5);
                    }}
                    className={`flex items-center justify-center gap-2 p-4 rounded-lg border-2 transition-all ${
                      contributionType === 'percentage'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-gray-300 bg-white text-gray-700 hover:border-indigo-300'
                    }`}
                  >
                    <Percent className="w-5 h-5" />
                    <span className="font-semibold">Percentage</span>
                  </button>
                  <button
                    onClick={() => {
                      setContributionType('fixed');
                      if (contributionValue < 50) setContributionValue(200);
                    }}
                    className={`flex items-center justify-center gap-2 p-4 rounded-lg border-2 transition-all ${
                      contributionType === 'fixed'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-gray-300 bg-white text-gray-700 hover:border-indigo-300'
                    }`}
                  >
                    <DollarSign className="w-5 h-5" />
                    <span className="font-semibold">Fixed Amount</span>
                  </button>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  {contributionType === 'percentage' 
                    ? 'Percentage of Salary' 
                    : 'Amount per Paycheck'}
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min={contributionType === 'percentage' ? 0 : 0}
                    max={contributionType === 'percentage' ? 20 : 1000}
                    step={contributionType === 'percentage' ? 0.5 : 10}
                    value={contributionValue}
                    onChange={(e) => setContributionValue(Number(e.target.value))}
                    className="flex-1 h-2 bg-indigo-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <div className="flex items-center gap-1 min-w-[100px]">
                    <input
                      type="number"
                      value={contributionValue}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '') {
                          setContributionValue(0);
                        } else {
                          setContributionValue(Number(val));
                        }
                      }}
                      onFocus={(e) => e.target.select()}
                      className="w-20 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                    />
                    <span className="text-gray-600 font-semibold">
                      {contributionType === 'percentage' ? '%' : '$'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleSave}
                disabled={isLoading}
                className={`w-full py-3 px-6 rounded-lg font-semibold text-white transition-all ${
                  isLoading
                    ? 'bg-gray-400 cursor-not-allowed'
                    : saveSuccess
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {isLoading ? 'Saving...' : saveSuccess ? '✓ Saved Successfully!' : 'Save Contribution Rate'}
              </button>
            </div>

            {/* Incremental Impact Box */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg shadow-lg p-6 border-2 border-green-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-600" />
                Impact of Saving 1% More
              </h3>
              <p className="text-sm text-gray-600 mb-2">
                If you increase your contribution by just 1% of your salary:
              </p>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-700">Additional per paycheck:</span>
                  <span className="font-semibold text-gray-800">
                    ${incrementalData.perPaycheck.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-700">Additional per year:</span>
                  <span className="font-semibold text-gray-800">
                    ${incrementalData.perYear.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="border-t border-green-200 pt-2 mt-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-gray-700">Extra at retirement (age {retirementAge}):</span>
                    <span className="font-bold text-green-600 text-lg">
                      +${incrementalImpact.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-3">
                That's {((incrementalImpact / futureValue) * 100).toFixed(1)}% more in retirement savings!
              </p>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
                <h2 className="text-xl font-semibold text-gray-800">Retirement Impact</h2>
              </div>
              
              <div className="mb-6 p-4 bg-indigo-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Projected balance at age {retirementAge}</p>
                <p className="text-4xl font-bold text-indigo-600">
                  ${futureValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  Assuming {(assumedReturn * 100).toFixed(0)}% annual return over {yearsToRetirement} years
                </p>
              </div>

              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={projectionData} margin={{ top: 5, right: 30, left: 20, bottom: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="age" 
                    label={{ value: 'Age', position: 'insideBottom', offset: -10 }}
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis 
                    tickFormatter={formatLargeNumber}
                    tick={{ fontSize: 12 }}
                    width={80}
                    label={{ value: 'Balance', angle: -90, position: 'insideLeft', offset: 10 }}
                  />
                  <Tooltip 
                    formatter={(value) => `$${Number(value).toLocaleString()}`}
                    labelFormatter={(label) => `Age ${label}`}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="balance" 
                    stroke="#4f46e5" 
                    strokeWidth={3}
                    dot={{ fill: '#4f46e5', r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}