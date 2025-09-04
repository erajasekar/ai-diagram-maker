import Link from "next/link";
import { ArrowRight, Zap, Brain, Code2, Palette, Users, Clock, FileX, FileText, MessageSquare } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <nav className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">AI Diagram Maker</span>
          </div>
          <div className="hidden md:flex items-center space-x-6">
            <a href="#features" className="text-gray-600 hover:text-gray-900 transition-colors">Features</a>
            <a href="#benefits" className="text-gray-600 hover:text-gray-900 transition-colors">Benefits</a>
            <Link 
              href="/chat" 
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Get Started
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
            Create Software Diagrams
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent block">
              Through Conversation
            </span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Skip the complex diagramming tools. Just describe your system architecture, 
            and watch as AI transforms your words into professional software engineering diagrams.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link 
              href="/chat" 
              className="bg-blue-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-blue-700 transition-colors inline-flex items-center justify-center gap-2"
            >
              Start Creating Diagrams <ArrowRight className="w-5 h-5" />
            </Link>
            <button className="border-2 border-gray-300 text-gray-700 px-8 py-4 rounded-lg text-lg font-semibold hover:border-gray-400 transition-colors">
              Watch Demo
            </button>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="bg-white py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-8">
              The Problem with Traditional Diagram Tools
            </h2>
            <div className="grid md:grid-cols-3 gap-8 mb-12">
              <div className="p-6 bg-red-50 rounded-lg">
                <Clock className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Time Consuming</h3>
                <p className="text-gray-600">Hours spent on drag-and-drop interfaces, alignment, and styling instead of focusing on architecture</p>
              </div>
              <div className="p-6 bg-red-50 rounded-lg">
                <Palette className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Complex Learning Curve</h3>
                <p className="text-gray-600">Steep learning curves for tools like Visio, Lucidchart, or draw.io that require design expertise</p>
              </div>
              <div className="p-6 bg-red-50 rounded-lg">
                <FileX className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Manual Diagram Translation</h3>
                <p className="text-gray-600">Unable to directly convert existing meeting notes, documentation, or source code into visual diagrams</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section className="py-16 bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-8">
              Our Solution: AI-Powered Diagram Generation
            </h2>
            <div className="bg-white rounded-2xl p-8 shadow-lg mb-12">
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div className="text-left">
                  <h3 className="text-2xl font-semibold text-gray-900 mb-4">
                    Just Describe Your System
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Use natural language to describe your software design or architecture. Our AI understands 
                    technical concepts and automatically generates professional diagrams using D2 language.
                  </p>
                  <ul className="space-y-3 text-gray-600">
                    <li className="flex items-center gap-2">
                      <Zap className="w-5 h-5 text-green-500" />
                      No drag-and-drop required
                    </li>
                    <li className="flex items-center gap-2">
                      <Brain className="w-5 h-5 text-green-500" />
                      AI handles layout and styling
                    </li>
                    <li className="flex items-center gap-2">
                      <Code2 className="w-5 h-5 text-green-500" />
                      Generates clean D2 code
                    </li>
                    <li className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-green-500" />
                      Edit through natural conversation
                    </li>
                  </ul>
                </div>
                <div className="bg-gray-100 rounded-lg p-6">
                  <div className="bg-white rounded border p-4 mb-4">
                    <p className="text-sm text-gray-600 mb-2">User Input:</p>
                    <p className="text-gray-900">&quot;Create a microservices architecture with an API gateway, user service, payment service, and PostgreSQL database&quot;</p>
                  </div>
                  <div className="bg-blue-50 rounded border p-4">
                    <p className="text-sm text-blue-600 mb-2">AI Output:</p>
                    <p className="text-gray-700 text-sm">✨ Professional diagram with proper shapes, colors, and connections generated instantly</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="bg-white py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-8">
              Why Choose AI Diagram Maker?
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
              <div className="p-6 border border-gray-200 rounded-lg hover:shadow-lg transition-shadow">
                <Zap className="w-12 h-12 text-blue-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">10x Faster</h3>
                <p className="text-gray-600">Create diagrams in seconds, not hours. Focus on architecture, not tool mechanics.</p>
              </div>
              <div className="p-6 border border-gray-200 rounded-lg hover:shadow-lg transition-shadow">
                <Brain className="w-12 h-12 text-purple-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">AI-Powered</h3>
                <p className="text-gray-600">Leverages advanced AI to understand context and generate appropriate diagrams.</p>
              </div>
              <div className="p-6 border border-gray-200 rounded-lg hover:shadow-lg transition-shadow">
                <Code2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Code-Based</h3>
                <p className="text-gray-600">Uses D2 language for version control, reproducibility, and easy modifications.</p>
              </div>
              <div className="p-6 border border-gray-200 rounded-lg hover:shadow-lg transition-shadow">
                <FileText className="w-12 h-12 text-orange-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Multi-Source Input</h3>
                <p className="text-gray-600">Create diagrams from existing sources like meeting notes, docs, and source code.</p>
              </div>
              <div className="p-6 border border-gray-200 rounded-lg hover:shadow-lg transition-shadow">
                <MessageSquare className="w-12 h-12 text-indigo-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Conversational Interface</h3>
                <p className="text-gray-600">Offers a frictionless, two-way conversational interface that combines D2's power with AI co-pilot experience.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-blue-600 to-purple-600 py-16">
        <div className="container mx-auto px-4 text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-white mb-4">
              Ready to Transform Your Diagram Creation?
            </h2>
            <p className="text-xl text-blue-100 mb-8">
              Join thousands of engineers who&apos;ve already made the switch to AI-powered diagramming.
            </p>
            <Link 
              href="/chat" 
              className="bg-white text-blue-600 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-gray-100 transition-colors inline-flex items-center gap-2"
            >
              Start Creating Now <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <div className="w-6 h-6 bg-gradient-to-br from-blue-600 to-purple-600 rounded flex items-center justify-center">
              <Brain className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-semibold">AI Diagram Maker</span>
          </div>
          <p className="text-gray-400">
            Built with ❤️ for engineers who value efficiency
          </p>
        </div>
      </footer>
    </div>
  );
}