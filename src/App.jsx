import React, { useMemo, useState } from 'react';
import {
  ScatterChart as ScatterIcon,
  TrendingDown,
  LayoutGrid,
  Table2,
} from 'lucide-react';
import { SAMPLE_DATASET } from './sampleDataset';
import { parseDatasetFile } from './dataParser';
import {
  fitTransformTfidf,
  runKMeans,
  computeElbowMethod,
  computePca2D,
} from './mlEngine';
import { getDefaultClusterName } from './constants';
import Sidebar from './components/Sidebar';
import KpiBar from './components/KpiBar';
import PcaScatterTab from './components/PcaScatterTab';
import ElbowMethodTab from './components/ElbowMethodTab';
import ClusterCardsTab from './components/ClusterCardsTab';
import PromptExplorerTab from './components/PromptExplorerTab';
import PromptDetailDrawer from './components/PromptDetailDrawer';

const TABS = [
  { id: 'pca', label: '2D PCA Scatter Map', icon: ScatterIcon },
  { id: 'elbow', label: 'Elbow Method Chart', icon: TrendingDown },
  { id: 'clusters', label: 'Cluster Pattern Cards', icon: LayoutGrid },
  { id: 'explorer', label: 'Prompt Explorer & Live Classifier', icon: Table2 },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [datasetMode, setDatasetMode] = useState('sample');
  const [uploadedData, setUploadedData] = useState(null);
  const [selectedColumn, setSelectedColumn] = useState('prompt');
  const [uploadError, setUploadError] = useState('');

  const [k, setK] = useState(4);
  const [maxFeatures, setMaxFeatures] = useState(250);
  const [runSeed, setRunSeed] = useState(1337);

  const [activeTab, setActiveTab] = useState('pca');
  const [selectedPromptItem, setSelectedPromptItem] = useState(null);
  const [customClusterNames, setCustomClusterNames] = useState({});

  // Active raw records & column headers
  const activeHeaders = useMemo(() => {
    if (datasetMode === 'upload' && uploadedData) {
      return uploadedData.headers;
    }
    return ['prompt', 'pattern_hint'];
  }, [datasetMode, uploadedData]);

  const activeRows = useMemo(() => {
    const sourceRecords =
      datasetMode === 'upload' && uploadedData
        ? uploadedData.records
        : SAMPLE_DATASET;

    return sourceRecords
      .map((record, idx) => ({
        rawRecord: record,
        sourceIndex: idx,
        prompt: String(record?.[selectedColumn] ?? '').trim(),
      }))
      .filter((row) => row.prompt.length > 0);
  }, [datasetMode, uploadedData, selectedColumn]);

  const promptTexts = useMemo(
    () => activeRows.map((row) => row.prompt),
    [activeRows]
  );

  // 1. Fit TF-IDF Vectorizer
  const tfidfResult = useMemo(() => {
    if (promptTexts.length === 0) {
      return {
        vectors: [],
        vectorizer: {
          vocabulary: [],
          idfValues: new Float64Array(0),
          termToIndex: new Map(),
          vocabSize: 0,
          totalUniqueTerms: 0,
        },
        tfidfTimeMs: 0,
      };
    }
    const t0 = performance.now();
    const res = fitTransformTfidf(promptTexts, maxFeatures);
    const t1 = performance.now();
    return { ...res, tfidfTimeMs: t1 - t0 };
  }, [promptTexts, maxFeatures]);

  // 2. Compute Elbow Method across k = 2..8 whenever dataset/vocab/seed changes
  const elbowResult = useMemo(() => {
    if (tfidfResult.vectors.length < 2) {
      return { curve: [], suggestedK: 2 };
    }
    return computeElbowMethod(
      tfidfResult.vectors,
      tfidfResult.vectorizer.vocabulary,
      2,
      8,
      runSeed
    );
  }, [tfidfResult, runSeed]);

  // 3. Run K-Means++ & 2D PCA Projection for active k
  const mlOutput = useMemo(() => {
    const t0 = performance.now();
    const { vectors, vectorizer, tfidfTimeMs } = tfidfResult;
    if (vectors.length === 0) {
      return {
        kmeans: {
          k: 0,
          assignments: [],
          centroids: [],
          wcss: 0,
          clusterKeywords: [],
          clusterCounts: [],
        },
        pca: {
          points: [],
          projectedCentroids: [],
          explainedVariance: [0, 0],
        },
        executionTimeMs: 1,
      };
    }

    const kmeans = runKMeans(vectors, vectorizer.vocabulary, k, {
      restarts: 8,
      seed: runSeed,
    });
    const pca = computePca2D(vectors, kmeans.centroids);
    const t1 = performance.now();

    return {
      kmeans,
      pca,
      executionTimeMs: Math.max(1, Math.round(tfidfTimeMs + (t1 - t0))),
    };
  }, [tfidfResult, k, runSeed]);

  // Combine row data with cluster assignment & PCA coordinates
  const clusteredItems = useMemo(() => {
    return activeRows.map((row, idx) => {
      const pt = mlOutput.pca.points[idx] || { x: 0, y: 0 };
      const cluster = mlOutput.kmeans.assignments[idx] ?? 0;
      return {
        index: idx,
        prompt: row.prompt,
        rawRecord: row.rawRecord,
        cluster,
        x: pt.x,
        y: pt.y,
      };
    });
  }, [activeRows, mlOutput]);

  // Resolve cluster display names (custom user edits or auto-generated from top keywords)
  const clusterNames = useMemo(() => {
    const names = {};
    for (let c = 0; c < mlOutput.kmeans.k; c++) {
      const custom = customClusterNames[c];
      names[c] =
        custom !== undefined
          ? custom
          : getDefaultClusterName(c, mlOutput.kmeans.clusterKeywords[c]);
    }
    return names;
  }, [mlOutput.kmeans.k, mlOutput.kmeans.clusterKeywords, customClusterNames]);

  const handleSelectSample = () => {
    setDatasetMode('sample');
    setSelectedColumn('prompt');
    setUploadError('');
    setCustomClusterNames({});
    setSelectedPromptItem(null);
  };

  const handleUploadFile = async (file) => {
    try {
      setUploadError('');
      const parsed = await parseDatasetFile(file);
      if (parsed.records.length < 2) {
        throw new Error('Dataset must contain at least 2 non-empty rows.');
      }
      setUploadedData(parsed);
      setDatasetMode('upload');
      setSelectedColumn(parsed.defaultColumn);
      setCustomClusterNames({});
      setSelectedPromptItem(null);
    } catch (err) {
      setUploadError(err.message || 'Failed to parse uploaded file.');
    }
  };

  const handleChangeColumn = (col) => {
    setSelectedColumn(col);
    setCustomClusterNames({});
    setSelectedPromptItem(null);
  };

  const handleChangeK = (newK) => {
    setK(newK);
    setCustomClusterNames({});
    setSelectedPromptItem(null);
  };

  const handleChangeMaxFeatures = (newMax) => {
    setMaxFeatures(newMax);
    setCustomClusterNames({});
  };

  const handleRerunClustering = () => {
    setRunSeed((prev) => prev + 101);
    setCustomClusterNames({});
    setSelectedPromptItem(null);
  };

  const handleRenameCluster = (clusterIdx, newName) => {
    setCustomClusterNames((prev) => ({
      ...prev,
      [clusterIdx]: newName,
    }));
  };

  return (
    <div
      className={`min-h-screen flex flex-col lg:flex-row transition-colors ${
        darkMode
          ? 'bg-slate-950 text-slate-100'
          : 'bg-slate-100 text-slate-900'
      }`}
    >
      {/* Left Configuration Sidebar */}
      <Sidebar
        datasetMode={datasetMode}
        onSelectSample={handleSelectSample}
        onUploadFile={handleUploadFile}
        fileName={uploadedData?.fileName || ''}
        headers={activeHeaders}
        selectedColumn={selectedColumn}
        onChangeColumn={handleChangeColumn}
        uploadError={uploadError}
        k={k}
        onChangeK={handleChangeK}
        suggestedK={elbowResult.suggestedK}
        maxFeatures={maxFeatures}
        onChangeMaxFeatures={handleChangeMaxFeatures}
        onRerunClustering={handleRerunClustering}
        promptCount={activeRows.length}
        executionTimeMs={mlOutput.executionTimeMs}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      />

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6 overflow-x-hidden">
        {/* Top KPI Summary Bar */}
        <KpiBar
          totalPrompts={activeRows.length}
          activeK={mlOutput.kmeans.k}
          suggestedK={elbowResult.suggestedK}
          wcss={mlOutput.kmeans.wcss}
          vocabSize={tfidfResult.vectorizer.vocabSize}
          maxFeatures={maxFeatures}
          darkMode={darkMode}
        />

        {/* Workspace Navigation Tabs */}
        <div
          className={`flex flex-wrap gap-1.5 p-1.5 rounded-2xl border ${
            darkMode
              ? 'bg-slate-900/90 border-slate-800'
              : 'bg-white border-slate-200 shadow-xs'
          }`}
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                    : darkMode
                    ? 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Content */}
        {activeRows.length < 2 ? (
          <div
            className={`rounded-2xl border p-8 text-center text-sm ${
              darkMode
                ? 'bg-slate-900/80 border-slate-800 text-slate-300'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            Selected column <span className="font-mono font-bold">{selectedColumn}</span>{' '}
            has fewer than 2 non-empty text prompts. Please choose another prompt column
            in the left sidebar.
          </div>
        ) : (
          <>
            {activeTab === 'pca' && (
              <PcaScatterTab
                items={clusteredItems}
                k={mlOutput.kmeans.k}
                projectedCentroids={mlOutput.pca.projectedCentroids}
                explainedVariance={mlOutput.pca.explainedVariance}
                clusterNames={clusterNames}
                clusterKeywords={mlOutput.kmeans.clusterKeywords}
                clusterCounts={mlOutput.kmeans.clusterCounts}
                onSelectPrompt={setSelectedPromptItem}
                darkMode={darkMode}
              />
            )}

            {activeTab === 'elbow' && (
              <ElbowMethodTab
                elbowCurve={elbowResult.curve}
                suggestedK={elbowResult.suggestedK}
                activeK={mlOutput.kmeans.k}
                onSelectK={handleChangeK}
                darkMode={darkMode}
              />
            )}

            {activeTab === 'clusters' && (
              <ClusterCardsTab
                k={mlOutput.kmeans.k}
                items={clusteredItems}
                vectors={tfidfResult.vectors}
                centroids={mlOutput.kmeans.centroids}
                clusterKeywords={mlOutput.kmeans.clusterKeywords}
                clusterCounts={mlOutput.kmeans.clusterCounts}
                clusterNames={clusterNames}
                onRenameCluster={handleRenameCluster}
                onSelectPrompt={setSelectedPromptItem}
                darkMode={darkMode}
              />
            )}

            {activeTab === 'explorer' && (
              <PromptExplorerTab
                items={clusteredItems}
                k={mlOutput.kmeans.k}
                vectorizer={tfidfResult.vectorizer}
                centroids={mlOutput.kmeans.centroids}
                clusterNames={clusterNames}
                onSelectPrompt={setSelectedPromptItem}
                darkMode={darkMode}
              />
            )}
          </>
        )}
      </main>

      {/* Detail Drawer when clicking any scatter dot or prompt row */}
      <PromptDetailDrawer
        item={selectedPromptItem}
        clusterNames={clusterNames}
        clusterKeywords={mlOutput.kmeans.clusterKeywords}
        darkMode={darkMode}
        onClose={() => setSelectedPromptItem(null)}
      />
    </div>
  );
}
