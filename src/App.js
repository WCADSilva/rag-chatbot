import React, { useState, useRef, useEffect } from 'react';
import { Send, FileText, Plus, X, Database } from 'lucide-react';

const CasualRAGChatbot = () => {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hi! I can answer questions based on the documents you provide. Add some documents to get started!' }
  ]);
  const [input, setInput] = useState('');
  const [documents, setDocuments] = useState([
    { id: 1, title: 'Sample Doc', content: 'React is a JavaScript library for building user interfaces. It was developed by Facebook and is widely used for web applications.' },
    { id: 2, title: 'AI Basics', content: 'Artificial Intelligence enables machines to learn from experience and perform human-like tasks. Machine learning is a subset of AI that uses data to improve performance.' }
  ]);
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocContent, setNewDocContent] = useState('');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Simple cosine similarity for text matching
  const cosineSimilarity = (text1, text2) => {
    const words1 = text1.toLowerCase().split(/\W+/).filter(w => w.length > 2);
    const words2 = text2.toLowerCase().split(/\W+/).filter(w => w.length > 2);
    
    const allWords = [...new Set([...words1, ...words2])];
    const vec1 = allWords.map(w => words1.filter(x => x === w).length);
    const vec2 = allWords.map(w => words2.filter(x => x === w).length);
    
    const dotProduct = vec1.reduce((sum, val, i) => sum + val * vec2[i], 0);
    const mag1 = Math.sqrt(vec1.reduce((sum, val) => sum + val * val, 0));
    const mag2 = Math.sqrt(vec2.reduce((sum, val) => sum + val * val, 0));
    
    return mag1 && mag2 ? dotProduct / (mag1 * mag2) : 0;
  };

  // Retrieve relevant documents
  const retrieveRelevantDocs = (query, topK = 2) => {
    const scored = documents.map(doc => ({
      ...doc,
      score: cosineSimilarity(query, doc.content)
    }));
    
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .filter(doc => doc.score > 0.1);
  };

  // Generate response based on retrieved docs
  const generateResponse = (query, relevantDocs) => {
    if (relevantDocs.length === 0) {
      return "I don't have enough information in my documents to answer that question. Try adding more documents or asking something else!";
    }

    const context = relevantDocs.map(doc => doc.content).join(' ');
    const queryLower = query.toLowerCase();
    
    // Simple keyword extraction and response generation
    if (queryLower.includes('what') || queryLower.includes('explain')) {
      const sentences = context.split(/[.!?]+/).filter(s => s.trim().length > 10);
      return sentences.slice(0, 2).join('. ') + '.';
    }
    
    return `Based on the documents: ${context.slice(0, 200)}...`;
  };

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);

    // RAG Pipeline
    const relevantDocs = retrieveRelevantDocs(input);
    const response = generateResponse(input, relevantDocs);

    setTimeout(() => {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: response,
        sources: relevantDocs.map(d => d.title)
      }]);
    }, 500);

    setInput('');
  };

  const addDocument = () => {
    if (!newDocTitle.trim() || !newDocContent.trim()) return;
    
    setDocuments(prev => [...prev, {
      id: Date.now(),
      title: newDocTitle,
      content: newDocContent
    }]);
    
    setNewDocTitle('');
    setNewDocContent('');
    setShowAddDoc(false);
  };

  const removeDocument = (id) => {
    setDocuments(prev => prev.filter(doc => doc.id !== id));
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar - Document Store */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-600" />
              <h2 className="font-semibold text-gray-800">Document Store</h2>
            </div>
            <button
              onClick={() => setShowAddDoc(!showAddDoc)}
              className="p-1 hover:bg-gray-100 rounded"
            >
              {showAddDoc ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
            </button>
          </div>
          
          {showAddDoc && (
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Document title"
                value={newDocTitle}
                onChange={(e) => setNewDocTitle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
              />
              <textarea
                placeholder="Document content"
                value={newDocContent}
                onChange={(e) => setNewDocContent(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm h-24 resize-none"
              />
              <button
                onClick={addDocument}
                className="w-full bg-blue-600 text-white py-2 rounded text-sm font-medium hover:bg-blue-700"
              >
                Add Document
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {documents.map(doc => (
            <div key={doc.id} className="bg-gray-50 p-3 rounded-lg border border-gray-200">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-gray-600 flex-shrink-0" />
                  <h3 className="font-medium text-sm text-gray-800">{doc.title}</h3>
                </div>
                <button
                  onClick={() => removeDocument(doc.id)}
                  className="text-gray-400 hover:text-red-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-gray-600 line-clamp-3">{doc.content}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        <div className="bg-white border-b border-gray-200 p-4">
          <h1 className="text-xl font-semibold text-gray-800">RAG Chatbot</h1>
          <p className="text-sm text-gray-600">Ask questions about your documents</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-xl ${msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200'} rounded-lg p-4 shadow-sm`}>
                <p className={`text-sm ${msg.role === 'user' ? 'text-white' : 'text-gray-800'}`}>
                  {msg.content}
                </p>
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-gray-200">
                    <p className="text-xs text-gray-500">
                      Sources: {msg.sources.join(', ')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="bg-white border-t border-gray-200 p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask a question about your documents..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              onClick={handleSend}
              className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CasualRAGChatbot;