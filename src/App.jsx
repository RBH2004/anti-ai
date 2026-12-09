import React, { useEffect, useMemo, useState } from 'react';
import {
  ScatterChart as ScatterIcon,
  TrendingDown,
  LayoutGrid,
  Table2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { SAMPLE_DATASET } from './sampleDataset';
import {
  computeElbowMethod,
  predictClusterForPrompt,
  runClusteringPipeline,
} from './mlEngine';
import { parseDatasetFile } from './datasetParser';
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

const EMPTY_ML_STATE = {
  k: 0,
  wcss: 0,
  vocabSize: 0,
  assignments: [],
  clusterCounts: [],
  clusterKeywords: [],
  representativeIndices: [],
  vectorizer: null,
  centroids: [],
  elbow: { curve: [], suggestedK: 4 },
  pca: { points: [], projectedCentroids: [], explainedVariance: [0, 0] },
  executionTimeMs: 0,
};

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [datasetMode, setDatasetMode] = useState('sample');
  const [sampleRecords, setSampleRecords] = useState(SAMPLE_DATASET);
  const [uploadedData, setUploadedData] = useState(null);
  const [selectedColumn, setSelectedColumn] = useState('prompt');
  const [uploadError, setUploadError] = useState('');

  const [k, setK] = useState(4);
  const [maxFeatures, setMaxFeatures] = useState(250);
  const [runSeed, setRunSeed] = useState(1337);

  const [mlOutput, setMlOutput] = useState(EMPTY_ML_STATE);
  const [isClustering, setIsClustering] = useState(true);
  const [apiError, setApiError] = useState('');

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
      datasetMode === 'upload' && uploadedData ? uploadedData.records : sampleRecords;

    return sourceRecords
      .map((record, idx) => ({
        rawRecord: record,
        sourceIndex: idx,
        prompt: String(record?.[selectedColumn] ?? '').trim(),
      }))
      .filter((row) => row.prompt.length > 0);
  }, [datasetMode, uploadedData, sampleRecords, selectedColumn]);

  const promptTexts = useMemo(
    () => activeRows.map((row) => row.prompt),
    [activeRows]
  );

  // Run TF-IDF + K-Means++ + Elbow + 2D PCA in the browser.
  useEffect(() => {
    if (promptTexts.length < 2) {
      setMlOutput(EMPTY_ML_STATE);
      setIsClustering(false);
      return;
    }

    let active = true;
    setIsClustering(true);
    setApiError('');

    const timer = setTimeout(() => {
      try {
        const start = performance.now();
        const { vectors, vectorizer, kmeans, pca } = runClusteringPipeline(promptTexts, {
          k,
          maxFeatures,
          seed: runSeed,
        });
        const elbow = computeElbowMethod(vectors, vectorizer.vocabulary, 2, 8, runSeed);
        const totalExecutionTimeMs = Math.max(1, Math.round(performance.now() - start));
        const representativeIndices = kmeans.centroids.map((centroid, clusterIdx) =>
          kmeans.assignments
            .map((assignment, index) => ({ assignment, index }))
            .filter(({ assignment }) => assignment === clusterIdx)
            .sort((a, b) => {
              const distance = (left) => {
                let sum = 0;
                for (let i = 0; i < left.length; i++) {
                  const diff = left[i] - centroid[i];
                  sum += diff * diff;
                }
                return sum;
              };
              return distance(vectors[a.index]) - distance(vectors[b.index]);
            })
            .slice(0, 3)
            .map(({ index }) => index)
        );

        if (active) {
          setMlOutput({
            k: kmeans.k,
            wcss: kmeans.wcss,
            vocabSize: vectorizer.vocabSize,
            assignments: kmeans.assignments,
            clusterCounts: kmeans.clusterCounts,
            clusterKeywords: kmeans.clusterKeywords,
            representativeIndices,
            vectorizer,
            centroids: kmeans.centroids,
            elbow,
            pca,
            executionTimeMs: totalExecutionTimeMs,
          });
        }
      } catch (err) {
        if (active) setApiError(err.message || 'Clustering failed.');
      } finally {
        if (active) setIsClustering(false);
      }
    }, 60);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [promptTexts, k, maxFeatures, runSeed]);

  // Combine row data with cluster assignment & PCA coordinates
  const clusteredItems = useMemo(() => {
    return activeRows.map((row, idx) => {
      const pt = mlOutput.pca?.points?.[idx] || { x: 0, y: 0 };
      const cluster = mlOutput.assignments?.[idx] ?? 0;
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
    for (let c = 0; c < mlOutput.k; c++) {
      const custom = customClusterNames[c];
      names[c] =
        custom !== undefined
          ? custom
          : getDefaultClusterName(c, mlOutput.clusterKeywords?.[c]);
    }
    return names;
  }, [mlOutput.k, mlOutput.clusterKeywords, customClusterNames]);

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
        darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'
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
        suggestedK={mlOutput.elbow?.suggestedK}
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
        {apiError && (
          <div
            className={`rounded-2xl border p-4 flex items-start gap-3 text-xs ${
              darkMode
                ? 'bg-rose-950/40 border-rose-800/70 text-rose-200'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
            <div>
              <div className="font-bold">Clustering failed</div>
              <p className="mt-0.5">
              {apiError}
              </p>
            </div>
          </div>
        )}

        {/* Top KPI Summary Bar */}
        <KpiBar
          totalPrompts={activeRows.length}
          activeK={mlOutput.k}
          suggestedK={mlOutput.elbow?.suggestedK || 4}
          wcss={mlOutput.wcss}
          vocabSize={mlOutput.vocabSize}
          maxFeatures={maxFeatures}
          darkMode={darkMode}
        />

        {/* Workspace Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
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

          {isClustering && (
            <div className="inline-flex items-center gap-2 text-xs font-medium text-indigo-400 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/25">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Running clustering...
            </div>
          )}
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
                k={mlOutput.k}
                projectedCentroids={mlOutput.pca?.projectedCentroids || []}
                explainedVariance={mlOutput.pca?.explainedVariance || [0, 0]}
                clusterNames={clusterNames}
                clusterKeywords={mlOutput.clusterKeywords || []}
                clusterCounts={mlOutput.clusterCounts || []}
                onSelectPrompt={setSelectedPromptItem}
                darkMode={darkMode}
              />
            )}

            {activeTab === 'elbow' && (
              <ElbowMethodTab
                elbowCurve={mlOutput.elbow?.curve || []}
                suggestedK={mlOutput.elbow?.suggestedK || 4}
                activeK={mlOutput.k}
                onSelectK={handleChangeK}
                darkMode={darkMode}
              />
            )}

            {activeTab === 'clusters' && (
              <ClusterCardsTab
                k={mlOutput.k}
                items={clusteredItems}
                representativeIndices={mlOutput.representativeIndices || []}
                clusterKeywords={mlOutput.clusterKeywords || []}
                clusterCounts={mlOutput.clusterCounts || []}
                clusterNames={clusterNames}
                onRenameCluster={handleRenameCluster}
                onSelectPrompt={setSelectedPromptItem}
                darkMode={darkMode}
              />
            )}

            {activeTab === 'explorer' && (
              <PromptExplorerTab
                items={clusteredItems}
                vectorizer={mlOutput.vectorizer}
                centroids={mlOutput.centroids}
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
        clusterKeywords={mlOutput.clusterKeywords || []}
        darkMode={darkMode}
        onClose={() => setSelectedPromptItem(null)}
      />
    </div>
  );
}
