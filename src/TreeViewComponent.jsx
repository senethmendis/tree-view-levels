import React, { useState, useMemo } from "react";
import {
  ChevronRight,
  ChevronDown,
  Building2,
  MapIcon,
  MapPin,
  Route,
  Store,
  Users,
} from "lucide-react";
import { hierarchyData } from "./constants";

// STEP 1: Transform flat data into a nested tree structure
function buildHierarchyTree(entities) {
  // Create a Map for O(1) lookup of entities by their code
  const entityMap = new Map(
    entities.map((entity) => [entity.entityCode, entity])
  );

  // Find all entity codes that appear as children
  const allChildCodes = new Set();
  entities.forEach((entity) => {
    entity.childEntityCodes.forEach((code) => allChildCodes.add(code));
  });

  // Root nodes are those NOT referenced as children (top-level regions)
  const rootEntities = entities.filter(
    (entity) => !allChildCodes.has(entity.entityCode)
  );

  // Recursively build tree structure
  function buildNode(entity) {
    return {
      ...entity,
      children: entity.childEntityCodes
        .map((code) => entityMap.get(code))
        .filter(Boolean) // Remove any undefined entries
        .map(buildNode), // Recursively build children
    };
  }

  return rootEntities.map(buildNode);
}

// STEP 2: Get appropriate icon based on level
function getLevelIcon(levelCode) {
  const icons = {
    L1: Building2,
    L2: MapIcon,
    L3: MapPin,
    L4: Route,
    L5: Store,
  };
  return icons[levelCode] || Building2;
}

// STEP 3: Get color scheme based on level
function getLevelColor(levelCode) {
  const colors = {
    L1: "text-purple-600 bg-purple-50",
    L2: "text-blue-600 bg-blue-50",
    L3: "text-green-600 bg-green-50",
    L4: "text-orange-600 bg-orange-50",
    L5: "text-red-600 bg-red-50",
  };
  return colors[levelCode] || "text-gray-600 bg-gray-50";
}

// STEP 4: Recursive Tree Node Component
function TreeNode({ node, depth = 0, searchTerm }) {
  const [isExpanded, setIsExpanded] = useState(depth < 2); // Auto-expand first 2 levels

  const hasChildren = node.children && node.children.length > 0;
  const Icon = getLevelIcon(node.levelCode);
  const colorClass = getLevelColor(node.levelCode);

  // Search highlighting logic
  const matchesSearch =
    searchTerm === "" ||
    node.entityName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    node.inChargeUserNames.some((name) =>
      name.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const childMatchesSearch = node.children?.some((child) =>
    child.entityName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Hide node if it doesn't match search and no children match
  if (searchTerm && !matchesSearch && !childMatchesSearch) {
    return null;
  }

  return (
    <div className="select-none">
      {/* Node Container */}
      <div
        className={`flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors ${
          matchesSearch && searchTerm ? "bg-yellow-50" : ""
        }`}
        style={{ marginLeft: `${depth * 24}px` }}
        onClick={() => hasChildren && setIsExpanded(!isExpanded)}
      >
        {/* Expand/Collapse Icon */}
        <div className="w-5 h-5 flex items-center justify-center">
          {hasChildren ? (
            isExpanded ? (
              <ChevronDown className="w-4 h-4 text-gray-600" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-600" />
            )
          ) : (
            <div className="w-4 h-4" />
          )}
        </div>

        {/* Level Icon */}
        <div className={`p-1.5 rounded ${colorClass}`}>
          <Icon className="w-4 h-4" />
        </div>

        {/* Entity Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-900">{node.entityName}</span>
            <span className="text-xs text-gray-500">({node.entityCode})</span>
            <span className="text-xs px-2 py-0.5 bg-gray-200 text-gray-700 rounded">
              {node.levelName}
            </span>
          </div>

          {/* Users in charge */}
          <div className="flex items-center gap-1 mt-1">
            <Users className="w-3 h-3 text-gray-400" />
            <span className="text-xs text-gray-600">
              {node.inChargeUserNames.join(", ")}
            </span>
          </div>
        </div>

        {/* Child count badge */}
        {hasChildren && (
          <span className="text-xs px-2 py-1 bg-gray-200 text-gray-700 rounded-full">
            {node.children.length}
          </span>
        )}
      </div>

      {/* Render Children */}
      {hasChildren && isExpanded && (
        <div>
          {node.children.map((child) => (
            <TreeNode
              key={child.entityCode}
              node={child}
              depth={depth + 1}
              searchTerm={searchTerm}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// STEP 5: Main Component with Search and Controls
export default function HierarchyTreeView() {
  const [searchTerm, setSearchTerm] = useState("");
  const [expandAll, setExpandAll] = useState(false);

  // Build tree structure using useMemo for performance
  const treeData = useMemo(() => {
    return buildHierarchyTree(hierarchyData.entities);
  }, []);

  // Calculate statistics
  const stats = useMemo(() => {
    const entities = hierarchyData.entities;
    return {
      totalEntities: entities.length,
      regions: entities.filter((e) => e.levelCode === "L1").length,
      areas: entities.filter((e) => e.levelCode === "L2").length,
      territories: entities.filter((e) => e.levelCode === "L3").length,
      routes: entities.filter((e) => e.levelCode === "L4").length,
      outlets: entities.filter((e) => e.levelCode === "L5").length,
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Organization Hierarchy
          </h1>
          <p className="text-gray-600 mb-4">
            {hierarchyData.tenantId.toUpperCase()} - {hierarchyData.status}
          </p>

          {/* Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div className="bg-purple-50 p-3 rounded-lg">
              <div className="text-xs text-purple-600 font-medium">Regions</div>
              <div className="text-2xl font-bold text-purple-700">
                {stats.regions}
              </div>
            </div>
            <div className="bg-blue-50 p-3 rounded-lg">
              <div className="text-xs text-blue-600 font-medium">Areas</div>
              <div className="text-2xl font-bold text-blue-700">
                {stats.areas}
              </div>
            </div>
            <div className="bg-green-50 p-3 rounded-lg">
              <div className="text-xs text-green-600 font-medium">
                Territories
              </div>
              <div className="text-2xl font-bold text-green-700">
                {stats.territories}
              </div>
            </div>
            <div className="bg-orange-50 p-3 rounded-lg">
              <div className="text-xs text-orange-600 font-medium">Routes</div>
              <div className="text-2xl font-bold text-orange-700">
                {stats.routes}
              </div>
            </div>
            <div className="bg-red-50 p-3 rounded-lg">
              <div className="text-xs text-red-600 font-medium">Outlets</div>
              <div className="text-2xl font-bold text-red-700">
                {stats.outlets}
              </div>
            </div>
            <div className="bg-gray-50 p-3 rounded-lg">
              <div className="text-xs text-gray-600 font-medium">Total</div>
              <div className="text-2xl font-bold text-gray-700">
                {stats.totalEntities}
              </div>
            </div>
          </div>
        </div>

        {/* Search and Controls */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Search by entity name or user..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={() => setSearchTerm("")}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Tree View */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Hierarchy Tree
          </h2>
          <div className="space-y-1">
            {treeData.map((rootNode) => (
              <TreeNode
                key={rootNode.entityCode}
                node={rootNode}
                searchTerm={searchTerm}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
