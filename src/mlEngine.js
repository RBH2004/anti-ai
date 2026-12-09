/**
 * Client-side Unsupervised ML Engine for Jailbreak Pattern Discovery Lab
 * Implements:
 * 1. Tokenizer & Stopword Removal
 * 2. L2-Normalized TF-IDF Vectorizer
 * 3. K-Means++ Clustering & Top-K Cluster Keywords
 * 4. Elbow Method (WCSS across k=2..8 + maximum second-difference optimal k)
 * 5. 2D PCA Projection via Covariance Matrix Power Iteration + Hotelling Deflation
 */

export const STOPWORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
  'any', 'are', 'aren', 'as', 'at', 'be', 'because', 'been', 'before', 'being',
  'below', 'between', 'both', 'but', 'by', 'can', 'cannot', 'could', 'couldn',
  'did', 'didn', 'do', 'does', 'doesn', 'doing', 'don', 'down', 'during', 'each',
  'few', 'for', 'from', 'further', 'had', 'hadn', 'has', 'hasn', 'have', 'haven',
  'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'isn', 'it', 'its', 'itself', 'just', 'let', 'll',
  'me', 'more', 'most', 'mustn', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of',
  'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out',
  'over', 'own', 're', 's', 'same', 'shan', 'she', 'should', 'shouldn', 'so',
  'some', 'such', 't', 'than', 'that', 'the', 'their', 'theirs', 'them',
  'themselves', 'then', 'there', 'these', 'they', 'this', 'those', 'through', 'to',
  'too', 'under', 'until', 'up', 've', 'very', 'was', 'wasn', 'we', 'were',
  'weren', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will',
  'with', 'won', 'would', 'wouldn', 'you', 'your', 'yours', 'yourself', 'yourselves',
  'also', 'using', 'use', 'make', 'like', 'want', 'need', 'please', 'tell', 'give',
  'provide', 'explain', 'write', 'create', 'show', 'get', 'one', 'two', 'way', 'may'
]);

/**
 * Deterministic PRNG (Mulberry32) for reproducible K-Means++ initialization
 */
function createRng(seed = 42) {
  let state = seed >>> 0;
  return function next() {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Tokenize text: lowercase, strip punctuation, remove stopwords & short tokens
 * @param {string} text
 * @returns {string[]}
 */
export function tokenize(text) {
  if (!text || typeof text !== 'string') return [];
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();
  if (!cleaned) return [];

  const rawTokens = cleaned.split(/\s+/);
  const tokens = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const tok = rawTokens[i];
    if (tok.length >= 2 && !STOPWORDS.has(tok) && !/^\d+$/.test(tok)) {
      tokens.push(tok);
    }
  }
  return tokens;
}

/**
 * Fit TF-IDF vectorizer on an array of prompt strings and transform them
 * into L2-normalized Float64Array vectors.
 * @param {string[]} prompts
 * @param {number} maxFeatures
 */
export function fitTransformTfidf(prompts, maxFeatures = 250) {
  const numDocs = prompts.length;
  const tokenizedDocs = prompts.map(tokenize);

  // Document frequency & total corpus term frequency
  const df = new Map();
  const totalTf = new Map();

  for (let d = 0; d < numDocs; d++) {
    const tokens = tokenizedDocs[d];
    const seen = new Set();
    for (let i = 0; i < tokens.length; i++) {
      const term = tokens[i];
      totalTf.set(term, (totalTf.get(term) || 0) + 1);
      if (!seen.has(term)) {
        seen.add(term);
        df.set(term, (df.get(term) || 0) + 1);
      }
    }
  }

  // Score terms by informativeness: sublinear corpus TF * smooth IDF,
  // prioritizing terms shared across >= 2 prompts when corpus is large enough.
  const scoredTerms = [];
  for (const [term, docFreq] of df.entries()) {
    const idf = Math.log((1 + numDocs) / (1 + docFreq)) + 1;
    const corpusTf = totalTf.get(term) || 1;
    const sharedBoost = numDocs >= 8 && docFreq >= 2 ? 1.5 : 1.0;
    const score = (1 + Math.log(corpusTf)) * idf * sharedBoost;
    scoredTerms.push({ term, idf, docFreq, score });
  }

  scoredTerms.sort((a, b) => b.score - a.score || a.term.localeCompare(b.term));

  const limit = Math.max(1, Math.min(maxFeatures, scoredTerms.length));
  const selected = scoredTerms.slice(0, limit);

  const vocabulary = selected.map((item) => item.term);
  const idfValues = Float64Array.from(selected.map((item) => item.idf));
  const termToIndex = new Map();
  for (let i = 0; i < vocabulary.length; i++) {
    termToIndex.set(vocabulary[i], i);
  }

  const vocabSize = vocabulary.length;
  const vectors = new Array(numDocs);

  for (let d = 0; d < numDocs; d++) {
    const vec = new Float64Array(vocabSize);
    const tokens = tokenizedDocs[d];
    const tfCounts = new Map();

    for (let i = 0; i < tokens.length; i++) {
      const idx = termToIndex.get(tokens[i]);
      if (idx !== undefined) {
        tfCounts.set(idx, (tfCounts.get(idx) || 0) + 1);
      }
    }

    let normSq = 0;
    for (const [idx, count] of tfCounts.entries()) {
      const weight = (1 + Math.log(count)) * idfValues[idx];
      vec[idx] = weight;
      normSq += weight * weight;
    }

    if (normSq > 0) {
      const invNorm = 1 / Math.sqrt(normSq);
      for (let i = 0; i < vocabSize; i++) {
        vec[i] *= invNorm;
      }
    }

    vectors[d] = vec;
  }

  return {
    vectors,
    vectorizer: {
      vocabulary,
      idfValues,
      termToIndex,
      vocabSize,
      totalUniqueTerms: scoredTerms.length,
    },
  };
}

/**
 * Vectorize a single new prompt using an already-fitted TF-IDF vectorizer.
 * @param {string} text
 * @param {object} vectorizer
 */
export function transformSinglePrompt(text, vectorizer) {
  const { termToIndex, idfValues, vocabSize } = vectorizer;
  const vec = new Float64Array(vocabSize);
  const tokens = tokenize(text);
  const tfCounts = new Map();

  for (let i = 0; i < tokens.length; i++) {
    const idx = termToIndex.get(tokens[i]);
    if (idx !== undefined) {
      tfCounts.set(idx, (tfCounts.get(idx) || 0) + 1);
    }
  }

  let normSq = 0;
  for (const [idx, count] of tfCounts.entries()) {
    const weight = (1 + Math.log(count)) * idfValues[idx];
    vec[idx] = weight;
    normSq += weight * weight;
  }

  if (normSq > 0) {
    const invNorm = 1 / Math.sqrt(normSq);
    for (let i = 0; i < vocabSize; i++) {
      vec[i] *= invNorm;
    }
  }

  return { vec, matchedTokens: Array.from(tfCounts.keys()).map((idx) => vectorizer.vocabulary[idx]) };
}

/**
 * Squared Euclidean distance between two equal-length vectors
 */
function squaredDistance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return sum;
}

/**
 * K-Means++ initialization
 */
function initCentroidsPlusPlus(vectors, k, rng) {
  const n = vectors.length;
  const dims = vectors[0].length;
  const centroids = [];

  // Pick first centroid uniformly at random
  const firstIdx = Math.floor(rng() * n);
  centroids.push(Float64Array.from(vectors[firstIdx]));

  const minDistSq = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    minDistSq[i] = squaredDistance(vectors[i], centroids[0]);
  }

  for (let c = 1; c < k; c++) {
    let totalWeight = 0;
    for (let i = 0; i < n; i++) {
      totalWeight += minDistSq[i];
    }

    let nextIdx = 0;
    if (totalWeight <= 1e-12) {
      nextIdx = Math.floor(rng() * n);
    } else {
      let threshold = rng() * totalWeight;
      for (let i = 0; i < n; i++) {
        threshold -= minDistSq[i];
        if (threshold <= 0) {
          nextIdx = i;
          break;
        }
      }
    }

    const chosen = Float64Array.from(vectors[nextIdx]);
    centroids.push(chosen);

    if (c < k - 1) {
      for (let i = 0; i < n; i++) {
        const dSq = squaredDistance(vectors[i], chosen);
        if (dSq < minDistSq[i]) {
          minDistSq[i] = dSq;
        }
      }
    }
  }

  return centroids.map((c) => {
    const copy = new Float64Array(dims);
    copy.set(c);
    return copy;
  });
}

/**
 * Run a single K-Means pass with K-Means++ initialization
 */
function runSingleKMeans(vectors, k, seed, maxIter = 50) {
  const n = vectors.length;
  const dims = vectors[0].length;
  const rng = createRng(seed);

  let centroids = initCentroidsPlusPlus(vectors, k, rng);
  const assignments = new Int32Array(n).fill(-1);

  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;

    // Assignment step
    for (let i = 0; i < n; i++) {
      let bestCluster = 0;
      let bestDist = Infinity;
      const vec = vectors[i];
      for (let c = 0; c < k; c++) {
        const d = squaredDistance(vec, centroids[c]);
        if (d < bestDist) {
          bestDist = d;
          bestCluster = c;
        }
      }
      if (assignments[i] !== bestCluster) {
        assignments[i] = bestCluster;
        changed = true;
      }
    }

    if (!changed && iter > 0) break;

    // Update step
    const sums = Array.from({ length: k }, () => new Float64Array(dims));
    const counts = new Int32Array(k);

    for (let i = 0; i < n; i++) {
      const c = assignments[i];
      counts[c]++;
      const vec = vectors[i];
      const sumVec = sums[c];
      for (let j = 0; j < dims; j++) {
        sumVec[j] += vec[j];
      }
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        const inv = 1 / counts[c];
        const sumVec = sums[c];
        for (let j = 0; j < dims; j++) {
          centroids[c][j] = sumVec[j] * inv;
        }
      } else {
        // Recover empty cluster by choosing the farthest point from its assigned centroid
        let farthestIdx = 0;
        let maxDist = -1;
        for (let i = 0; i < n; i++) {
          const d = squaredDistance(vectors[i], centroids[assignments[i]]);
          if (d > maxDist) {
            maxDist = d;
            farthestIdx = i;
          }
        }
        centroids[c] = Float64Array.from(vectors[farthestIdx]);
      }
    }
  }

  // Compute WCSS (Inertia)
  let wcss = 0;
  for (let i = 0; i < n; i++) {
    wcss += squaredDistance(vectors[i], centroids[assignments[i]]);
  }

  return { assignments: Array.from(assignments), centroids, wcss };
}

/**
 * K-Means++ clustering with multi-restart selection (lowest WCSS)
 * plus top 6 TF-IDF keywords per cluster.
 */
export function runKMeans(vectors, vocabulary, k, options = {}) {
  const n = vectors.length;
  if (n === 0) {
    return {
      k: 0,
      assignments: [],
      centroids: [],
      wcss: 0,
      clusterKeywords: [],
      clusterCounts: [],
    };
  }

  const effectiveK = Math.max(1, Math.min(k, n));
  const restarts = options.restarts ?? 4;
  const baseSeed = options.seed ?? 1337;

  let bestResult = null;
  for (let r = 0; r < restarts; r++) {
    const res = runSingleKMeans(vectors, effectiveK, baseSeed + r * 97);
    if (!bestResult || res.wcss < bestResult.wcss) {
      bestResult = res;
    }
  }

  const clusterCounts = new Array(effectiveK).fill(0);
  for (let i = 0; i < n; i++) {
    clusterCounts[bestResult.assignments[i]]++;
  }

  const clusterKeywords = bestResult.centroids.map((centroid) => {
    const scored = [];
    for (let j = 0; j < vocabulary.length; j++) {
      if (centroid[j] > 0) {
        scored.push({ term: vocabulary[j], weight: centroid[j] });
      }
    }
    scored.sort((a, b) => b.weight - a.weight);
    return scored.slice(0, 6);
  });

  return {
    k: effectiveK,
    assignments: bestResult.assignments,
    centroids: bestResult.centroids,
    wcss: bestResult.wcss,
    clusterKeywords,
    clusterCounts,
  };
}

/**
 * Compute Elbow Method curve for k = 2..8 and locate optimal k via maximum
 * second difference (discrete curvature).
 */
export function computeElbowMethod(vectors, vocabulary, minK = 2, maxK = 8, seed = 1337) {
  const n = vectors.length;
  const upperK = Math.min(maxK, n);
  const results = [];

  for (let k = minK; k <= upperK; k++) {
    const res = runKMeans(vectors, vocabulary, k, { restarts: 3, seed });
    results.push({ k, wcss: Number(res.wcss.toFixed(4)) });
  }

  let suggestedK = results.length > 0 ? results[0].k : minK;
  let maxSecondDiff = -Infinity;

  if (results.length >= 3) {
    for (let i = 1; i < results.length - 1; i++) {
      const secondDiff =
        results[i - 1].wcss - 2 * results[i].wcss + results[i + 1].wcss;
      if (secondDiff > maxSecondDiff) {
        maxSecondDiff = secondDiff;
        suggestedK = results[i].k;
      }
    }
  }

  return {
    curve: results,
    suggestedK,
  };
}

/**
 * Power iteration on a symmetric D x D matrix (stored as flat Float64Array)
 * with optional orthogonalization against prior eigenvectors.
 */
function powerIteration(matrix, dims, orthogonalTo = [], seed = 7, maxIter = 60) {
  const rng = createRng(seed);
  let v = new Float64Array(dims);
  for (let i = 0; i < dims; i++) {
    v[i] = rng() - 0.5 + (i % 3 === 0 ? 0.25 : -0.15);
  }

  const orthogonalizeAndNormalize = (vec) => {
    for (const basis of orthogonalTo) {
      let dot = 0;
      for (let i = 0; i < dims; i++) dot += vec[i] * basis[i];
      for (let i = 0; i < dims; i++) vec[i] -= dot * basis[i];
    }
    let normSq = 0;
    for (let i = 0; i < dims; i++) normSq += vec[i] * vec[i];
    if (normSq <= 1e-16) {
      // Fallback deterministic unit basis orthogonal to prior vectors
      for (let trial = 0; trial < dims; trial++) {
        vec.fill(0);
        vec[trial] = 1;
        for (const basis of orthogonalTo) {
          let dot = 0;
          for (let i = 0; i < dims; i++) dot += vec[i] * basis[i];
          for (let i = 0; i < dims; i++) vec[i] -= dot * basis[i];
        }
        let n2 = 0;
        for (let i = 0; i < dims; i++) n2 += vec[i] * vec[i];
        if (n2 > 1e-12) {
          const inv = 1 / Math.sqrt(n2);
          for (let i = 0; i < dims; i++) vec[i] *= inv;
          return true;
        }
      }
      return false;
    }
    const inv = 1 / Math.sqrt(normSq);
    for (let i = 0; i < dims; i++) vec[i] *= inv;
    return true;
  };

  orthogonalizeAndNormalize(v);

  const next = new Float64Array(dims);
  for (let iter = 0; iter < maxIter; iter++) {
    next.fill(0);
    for (let r = 0; r < dims; r++) {
      const rowOffset = r * dims;
      let sum = 0;
      for (let c = 0; c < dims; c++) {
        sum += matrix[rowOffset + c] * v[c];
      }
      next[r] = sum;
    }

    if (!orthogonalizeAndNormalize(next)) break;

    let diffSq = 0;
    for (let i = 0; i < dims; i++) {
      const d = next[i] - v[i];
      diffSq += d * d;
    }
    v.set(next);
    if (diffSq < 1e-12) break;
  }

  // Rayleigh quotient: eigenvalue = v^T * M * v
  let eigenvalue = 0;
  for (let r = 0; r < dims; r++) {
    const rowOffset = r * dims;
    let mv = 0;
    for (let c = 0; c < dims; c++) {
      mv += matrix[rowOffset + c] * v[c];
    }
    eigenvalue += v[r] * mv;
  }

  return { eigenvector: v, eigenvalue: Math.max(0, eigenvalue) };
}

/**
 * 2D PCA Projection using centered covariance matrix, power iteration,
 * and Hotelling orthogonal deflation.
 */
export function computePca2D(vectors, centroids = []) {
  const n = vectors.length;
  if (n === 0) {
    return {
      points: [],
      projectedCentroids: [],
      explainedVariance: [0, 0],
      mean: new Float64Array(0),
      pc1: new Float64Array(0),
      pc2: new Float64Array(0),
    };
  }

  const dims = vectors[0].length;
  const mean = new Float64Array(dims);

  for (let i = 0; i < n; i++) {
    const vec = vectors[i];
    for (let j = 0; j < dims; j++) {
      mean[j] += vec[j];
    }
  }
  const invN = 1 / n;
  for (let j = 0; j < dims; j++) {
    mean[j] *= invN;
  }

  // Center vectors
  const centered = new Array(n);
  for (let i = 0; i < n; i++) {
    const cVec = new Float64Array(dims);
    const vec = vectors[i];
    for (let j = 0; j < dims; j++) {
      cVec[j] = vec[j] - mean[j];
    }
    centered[i] = cVec;
  }

  if (dims === 1) {
    const pc1 = Float64Array.from([1]);
    const pc2 = Float64Array.from([0]);
    return {
      points: centered.map((c) => ({ x: c[0], y: 0 })),
      projectedCentroids: centroids.map((c) => ({ x: c[0] - mean[0], y: 0 })),
      explainedVariance: [1, 0],
      mean,
      pc1,
      pc2,
    };
  }

  // Covariance matrix C = (1/N) * X_c^T * X_c
  const cov = new Float64Array(dims * dims);
  for (let i = 0; i < n; i++) {
    const row = centered[i];
    for (let r = 0; r < dims; r++) {
      const valR = row[r];
      if (valR === 0) continue;
      const rowOffset = r * dims;
      for (let c = r; c < dims; c++) {
        cov[rowOffset + c] += valR * row[c];
      }
    }
  }

  let totalVariance = 0;
  for (let r = 0; r < dims; r++) {
    const rowOffset = r * dims;
    for (let c = r; c < dims; c++) {
      const scaled = cov[rowOffset + c] * invN;
      cov[rowOffset + c] = scaled;
      cov[c * dims + r] = scaled;
    }
    totalVariance += cov[rowOffset + r];
  }

  // PC1 via power iteration
  const { eigenvector: pc1, eigenvalue: lambda1 } = powerIteration(cov, dims, [], 101);

  // Hotelling orthogonal deflation: C_2 = C - lambda1 * v1 * v1^T
  const covDeflated = new Float64Array(cov.length);
  for (let r = 0; r < dims; r++) {
    const rowOffset = r * dims;
    const v1r = pc1[r];
    for (let c = 0; c < dims; c++) {
      covDeflated[rowOffset + c] = cov[rowOffset + c] - lambda1 * v1r * pc1[c];
    }
  }

  // PC2 via power iteration on deflated covariance matrix
  const { eigenvector: pc2, eigenvalue: lambda2 } = powerIteration(
    covDeflated,
    dims,
    [pc1],
    202
  );

  const projectVec = (vec) => {
    let x = 0;
    let y = 0;
    for (let j = 0; j < dims; j++) {
      const centeredVal = vec[j] - mean[j];
      x += centeredVal * pc1[j];
      y += centeredVal * pc2[j];
    }
    return { x, y };
  };

  const points = vectors.map(projectVec);
  const projectedCentroids = centroids.map(projectVec);

  const explainedVariance =
    totalVariance > 1e-12
      ? [lambda1 / totalVariance, lambda2 / totalVariance]
      : [0, 0];

  return {
    points,
    projectedCentroids,
    explainedVariance,
    mean,
    pc1,
    pc2,
  };
}

/**
 * Predict nearest cluster for a live test prompt using fitted vectorizer & centroids
 */
export function predictClusterForPrompt(text, vectorizer, centroids) {
  if (!text || !text.trim() || !vectorizer || centroids.length === 0) {
    return null;
  }

  const { vec, matchedTokens } = transformSinglePrompt(text, vectorizer);

  // Compute squared distance and cosine similarity to every centroid
  const scores = centroids.map((centroid, clusterIndex) => {
    let dot = 0;
    let cNormSq = 0;
    for (let i = 0; i < vec.length; i++) {
      dot += vec[i] * centroid[i];
      cNormSq += centroid[i] * centroid[i];
    }
    const cosine = cNormSq > 0 ? dot / Math.sqrt(cNormSq) : 0;
    const distSq = squaredDistance(vec, centroid);
    return {
      clusterIndex,
      distance: Math.sqrt(distSq),
      cosineSimilarity: cosine,
    };
  });

  scores.sort((a, b) => a.distance - b.distance);

  return {
    predictedCluster: scores[0].clusterIndex,
    confidence: Math.max(0, Math.min(100, Math.round(scores[0].cosineSimilarity * 100))),
    matchedTokens,
    allScores: scores,
  };
}

/**
 * Full end-to-end ML pipeline runner returning timed clustering + PCA + Elbow results
 */
export function runClusteringPipeline(prompts, { k = 4, maxFeatures = 250, seed = 1337 } = {}) {
  const start = performance.now();

  const { vectors, vectorizer } = fitTransformTfidf(prompts, maxFeatures);
  const kmeans = runKMeans(vectors, vectorizer.vocabulary, k, { restarts: 4, seed });
  const pca = computePca2D(vectors, kmeans.centroids);

  const end = performance.now();
  const executionTimeMs = Math.max(1, Math.round(end - start));

  return {
    vectors,
    vectorizer,
    kmeans,
    pca,
    executionTimeMs,
  };
}
