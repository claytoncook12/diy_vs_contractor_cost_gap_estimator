import { useState } from "react";
import { useAction } from "convex/react";
import { api } from "../convex/_generated/api";
import { toast } from "sonner";

type SkillLevel = "Beginner" | "Intermediate" | "Expert";

interface EstimateResult {
  diyEstimate: {
    totalCost: number;
    timeHours: number;
    redoRisk: number;
    additionalCosts: string[];
  };
  contractorEstimate: {
    totalCost: number;
    timeHours: number;
    warranty: string;
    professionalBenefits: string[];
  };
  recommendation: {
    choice: "DIY" | "Contractor";
    reasoning: string;
    confidenceLevel: string;
  };
}

export function EstimatorApp() {
  const [taskDescription, setTaskDescription] = useState("");
  const [skillLevel, setSkillLevel] = useState<SkillLevel>("Beginner");
  const [materialCost, setMaterialCost] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<EstimateResult | null>(null);

  const generateEstimate = useAction(api.estimates.generateEstimate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!taskDescription.trim()) {
      toast.error("Please describe your project");
      return;
    }
    
    const cost = parseFloat(materialCost);
    if (isNaN(cost) || cost < 0) {
      toast.error("Please enter a valid material cost");
      return;
    }

    setIsLoading(true);
    try {
      const estimate = await generateEstimate({
        taskDescription: taskDescription.trim(),
        skillLevel,
        materialCost: cost,
      });
      setResult(estimate);
      toast.success("Estimate generated successfully!");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      toast.error(`Failed to generate estimate: ${errorMessage}`);
      console.error("Estimate generation error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setTaskDescription("");
    setMaterialCost("");
    setSkillLevel("Beginner");
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatTime = (hours: number) => {
    if (hours < 1) return `${Math.round(hours * 60)} minutes`;
    if (hours < 24) return `${Math.round(hours)} hours`;
    const days = Math.round(hours / 8);
    return `${days} day${days > 1 ? 's' : ''}`;
  };

  if (result) {
    return (
      <div className="space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-navy mb-2">Cost Comparison Results</h2>
          <p className="text-gray-600">Based on your project: "{taskDescription}"</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* DIY Option */}
          <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
            <div className="bg-blue-50 px-6 py-4 border-b border-blue-100">
              <h3 className="text-xl font-semibold text-navy flex items-center">
                <span className="mr-2">🔨</span>
                DIY Approach
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Total Cost:</span>
                <span className="text-2xl font-bold text-navy">
                  {formatCurrency(result.diyEstimate.totalCost)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Time Required:</span>
                <span className="font-semibold">{formatTime(result.diyEstimate.timeHours)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Redo Risk:</span>
                <span className={`font-semibold ${result.diyEstimate.redoRisk > 30 ? 'text-red-600' : result.diyEstimate.redoRisk > 15 ? 'text-orange-500' : 'text-green-600'}`}>
                  {result.diyEstimate.redoRisk}%
                </span>
              </div>
              
              {result.diyEstimate.additionalCosts.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Potential Additional Costs:</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {result.diyEstimate.additionalCosts.map((cost, index) => (
                      <li key={index} className="flex items-start">
                        <span className="text-orange mr-2">•</span>
                        {cost}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Contractor Option */}
          <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
            <div className="bg-orange-50 px-6 py-4 border-b border-orange-100">
              <h3 className="text-xl font-semibold text-navy flex items-center">
                <span className="mr-2">👷</span>
                Contractor Approach
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Total Cost:</span>
                <span className="text-2xl font-bold text-navy">
                  {formatCurrency(result.contractorEstimate.totalCost)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Time Required:</span>
                <span className="font-semibold">{formatTime(result.contractorEstimate.timeHours)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Warranty:</span>
                <span className="font-semibold text-green-600">{result.contractorEstimate.warranty}</span>
              </div>
              
              {result.contractorEstimate.professionalBenefits.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Professional Benefits:</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {result.contractorEstimate.professionalBenefits.map((benefit, index) => (
                      <li key={index} className="flex items-start">
                        <span className="text-green-500 mr-2">✓</span>
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recommendation */}
        <div className={`bg-white rounded-lg shadow-lg border-2 p-6 ${
          result.recommendation.choice === 'DIY' ? 'border-blue-200 bg-blue-50' : 'border-orange-200 bg-orange-50'
        }`}>
          <div className="text-center mb-4">
            <h3 className="text-2xl font-bold text-navy mb-2">
              Recommendation: {result.recommendation.choice}
            </h3>
            <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
              result.recommendation.confidenceLevel === 'High' ? 'bg-green-100 text-green-800' :
              result.recommendation.confidenceLevel === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
              'bg-red-100 text-red-800'
            }`}>
              {result.recommendation.confidenceLevel} Confidence
            </span>
          </div>
          <p className="text-gray-700 leading-relaxed text-center max-w-3xl mx-auto">
            {result.recommendation.reasoning}
          </p>
        </div>

        <div className="text-center">
          <button
            onClick={handleReset}
            className="bg-navy text-white px-8 py-3 rounded-lg font-semibold hover:bg-navy-dark transition-colors shadow-md hover:shadow-lg"
          >
            Estimate Another Project
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-navy mb-4">
          DIY vs Contractor Cost Gap Estimator
        </h2>
        <p className="text-lg text-gray-600 leading-relaxed">
          Get an AI-powered analysis comparing DIY and contractor costs for your home improvement project.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="task" className="block text-sm font-semibold text-gray-700 mb-2">
              Project Description
            </label>
            <textarea
              id="task"
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
              placeholder="Describe your project (e.g., 'Install hardwood flooring in living room', 'Build a deck', 'Renovate bathroom')"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-navy focus:border-navy outline-none transition-colors resize-none"
              rows={3}
              required
            />
          </div>

          <div>
            <label htmlFor="skill" className="block text-sm font-semibold text-gray-700 mb-2">
              Your Skill Level
            </label>
            <select
              id="skill"
              value={skillLevel}
              onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-navy focus:border-navy outline-none transition-colors bg-white"
            >
              <option value="Beginner">Beginner - Limited experience with tools and projects</option>
              <option value="Intermediate">Intermediate - Some DIY experience and tool familiarity</option>
              <option value="Expert">Expert - Extensive experience with complex projects</option>
            </select>
          </div>

          <div>
            <label htmlFor="cost" className="block text-sm font-semibold text-gray-700 mb-2">
              Estimated Material Cost
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
              <input
                id="cost"
                type="number"
                value={materialCost}
                onChange={(e) => setMaterialCost(e.target.value)}
                placeholder="0"
                min="0"
                step="0.01"
                className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-navy focus:border-navy outline-none transition-colors"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-orange text-white py-4 px-6 rounded-lg font-semibold text-lg hover:bg-orange-dark transition-colors shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                Analyzing Your Project...
              </>
            ) : (
              'Evaluate Project'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
