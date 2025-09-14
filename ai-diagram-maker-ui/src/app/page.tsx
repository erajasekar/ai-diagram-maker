"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { ArrowRight, Zap, Brain, Code2, Palette, Users, Clock, RefreshCw, FileText, MessageSquare, ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import { createClient } from '@/lib/supabase/client';
import { User } from '@supabase/supabase-js';

export default function HomePage() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    };
    getUser();
  }, [supabase.auth]);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const faqs = [
    {
      question: "How does AI generate diagrams from text?",
      answer: "Our AI agent uses advanced language models to understand your natural language descriptions and converts them into structured diagram code. The AI analyzes your requirements, identifies components and relationships, then generates clean D2 code that represents your architecture visually."
    },
    {
      question: "What is D2 and why do you use it?",
      answer: "D2 (Declarative Diagramming) is a modern diagram-as-code language that's perfect for AI generation. We chose D2 because it has simple, intuitive syntax that's easy for AI to generate, powerful automatic layout engines that handle positioning and alignment, flexible styling and theming options, and integrations with popular tools like Confluence, Obsidian, and many developer workflows."
    },
    {
      question: "Can I edit the generated diagrams?",
      answer: "Absolutely! You can switch to code view to see and edit the underlying D2 code directly, or simply chat with the AI to request changes in natural language. The AI understands context and can modify existing diagrams based on your feedback, making iterative improvements easy."
    },
    {
      question: "What types of diagrams can I create?",
      answer: "You can create any type of software architecture diagram including system architecture, microservices, database schemas, network diagrams, flowcharts, sequence diagrams, and more. The AI is trained to understand various architectural patterns and can generate appropriate visual representations."
    },
    {
      question: "Do I need to learn D2 syntax?",
      answer: "Not at all! The AI handles all the D2 code generation for you. You just describe what you want in plain English. However, if you want to make manual tweaks, D2's syntax is very readable and easy to learn. You can reference the D2 documentation for advanced customizations."
    },
    {
      question: "How does this compare to traditional diagramming tools?",
      answer: "Traditional tools require manual drag-and-drop, complex UI navigation, and design skills. Our AI approach lets you focus on the architecture itself rather than tool mechanics. You get professional-looking diagrams instantly, with automatic layout and styling, plus the ability to iterate through conversation rather than manual editing."
    }
  ];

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
              href={user ? "/diagram/new" : "/login"} 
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
            Vibe create your diagrams
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent block">
            in natural language
            </span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Experience the future of diagramming. Chat with AI to create, edit, and iterate on 
            software diagrams in natural language. No drag-and-drop, no complex tools—just conversation.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link 
              href="/diagram/new" 
              className="bg-blue-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-blue-700 transition-colors inline-flex items-center justify-center gap-2"
            >
              Start Diagramming <ArrowRight className="w-5 h-5" />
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
                <RefreshCw className="w-12 h-12 text-red-500 mx-auto mb-4" />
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
              The Diagram IDE That Thinks Like You Do
            </h2>
            <div className="bg-white rounded-2xl p-8 shadow-lg mb-12">
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div className="text-left">
                  <h3 className="text-2xl font-semibold text-gray-900 mb-4">
                    Chat Your Way to Perfect Diagrams
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Like pair programming with Cursor, but for diagrams. Describe your architecture, 
                    iterate with feedback, and refine through conversation. AI understands context and 
                    generates professional D2 diagrams instantly.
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
              Why Developers Choose Our Diagram IDE
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-6 border border-gray-200 rounded-lg hover:shadow-lg transition-shadow">
                <Zap className="w-12 h-12 text-blue-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Developer Velocity</h3>
                <p className="text-gray-600">Ship diagrams as fast as you ship code. Focus on architecture, not tool learning curves.</p>
              </div>
              <div className="p-6 border border-gray-200 rounded-lg hover:shadow-lg transition-shadow">
                <Code2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Git-Native*</h3>
                <p className="text-gray-600">D2 diagrams live in your repo. Track changes, review diffs, and collaborate through your existing workflow.</p>
                <div className="mt-2">
                  <span className="bg-orange-100 text-orange-600 text-xs px-2 py-1 rounded-full font-medium">
                    Coming Soon
                  </span>
                </div>
              </div>
              <div className="p-6 border border-gray-200 rounded-lg hover:shadow-lg transition-shadow">
                <FileText className="w-12 h-12 text-orange-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Code-to-Diagram*</h3>
                <p className="text-gray-600">Import existing code, docs, or notes. AI transforms your development artifacts into visual diagrams.</p>
                <div className="mt-2">
                  <span className="bg-orange-100 text-orange-600 text-xs px-2 py-1 rounded-full font-medium">
                    Coming Soon
                  </span>
                </div>
              </div>
              <div className="p-6 border border-gray-200 rounded-lg hover:shadow-lg transition-shadow">
                <MessageSquare className="w-12 h-12 text-indigo-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Conversational</h3>
                <p className="text-gray-600">Iterate like pair programming. Describe changes in plain English, get instant visual feedback.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-16 bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Frequently Asked Questions
              </h2>
              <p className="text-xl text-gray-600">
                Learn how AI-powered diagram generation works and why we use D2
              </p>
            </div>
            
            <div className="space-y-4">
              {faqs.map((faq, index) => (
                <div key={index} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                  <button
                    onClick={() => toggleFaq(index)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
                  >
                    <h3 className="text-lg font-semibold text-gray-900 pr-4">
                      {faq.question}
                    </h3>
                    {openFaqIndex === index ? (
                      <ChevronUp className="w-5 h-5 text-gray-500 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-500 flex-shrink-0" />
                    )}
                  </button>
                  {openFaqIndex === index && (
                    <div className="px-6 pb-4">
                      <div className="border-t border-gray-100 pt-4">
                        <p className="text-gray-600 leading-relaxed">
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Additional Resources */}
            <div className="mt-12 bg-white rounded-xl p-6 border border-gray-200">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Learn More About D2
              </h3>
              <p className="text-gray-600 mb-4">
                D2 is the diagram-as-code language that powers our AI agent. It&apos;s designed for simplicity, 
                flexibility, and automatic layout - perfect for AI generation.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="https://d2lang.com/tour/hello-world/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  D2 Language Tour
                  <ExternalLink className="w-4 h-4" />
                </a>
                <a
                  href="https://d2lang.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  D2 Documentation
                  <ExternalLink className="w-4 h-4" />
                </a>
                <a
                  href="https://text-to-diagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Compare Diagram Languages
                  <ExternalLink className="w-4 h-4" />
                </a>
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
              Ready to Experience the Future of Diagramming?
            </h2>
            <p className="text-xl text-blue-100 mb-8">
              Join developers who&apos;ve discovered the power of conversational diagram creation. 
              Start building like you think.
            </p>
            <Link 
              href="/diagram/new" 
              className="bg-white text-blue-600 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-gray-100 transition-colors inline-flex items-center gap-2"
            >
              Start Diagramming <ArrowRight className="w-5 h-5" />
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