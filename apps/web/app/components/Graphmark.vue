<template>
  <svg data-graph-svg viewBox="0 0 420 420" fill="none" role="img" aria-label="Fleuris Multi-Cluster Graph">
    <!-- Subtle Connection Mesh -->
    <g stroke="#A8B9FF" stroke-linecap="round" stroke-linejoin="round">
      <!-- Outer Web Perimeter -->
      <g data-graph-layer="outer">
        <path
          data-graph-path
          d="M210 78 L 116 126 L 76 210 L 116 294 L 210 342 L 304 294 L 344 210 L 304 126 Z"
          stroke-width="1.2"
          opacity="0.32"
        />
      </g>

      <!-- Inner Polyline Links Between Primary Nodes -->
      <g data-graph-layer="inner">
        <path
          data-graph-path
          d="M210 124 L 134 166 L 134 254 L 210 296 L 286 254 L 286 166 Z"
          stroke-width="1.25"
          opacity="0.45"
        />
      </g>

      <!-- Radial Spokes into Central Perspective Hub (210, 210) -->
      <g data-graph-layer="spoke">
        <path data-graph-path d="M210 210 L 210 124" stroke-width="1.5" opacity="0.7" />
        <path data-graph-path d="M210 210 L 134 166" stroke-width="1.5" opacity="0.7" />
        <path data-graph-path d="M210 210 L 134 254" stroke-width="1.5" opacity="0.7" />
        <path data-graph-path d="M210 210 L 210 296" stroke-width="1.5" opacity="0.7" />
        <path data-graph-path d="M210 210 L 286 254" stroke-width="1.5" opacity="0.7" />
        <path data-graph-path d="M210 210 L 286 166" stroke-width="1.5" opacity="0.7" />
      </g>

      <!-- Outer Satellite Stems & Sub-Branches -->
      <g data-graph-layer="branch">
        <path data-graph-path d="M210 124 L 210 78" stroke-width="1.2" opacity="0.5" />
        <path data-graph-path d="M210 124 L 164 88" stroke-width="1.15" opacity="0.42" />
        <path data-graph-path d="M210 124 L 256 88" stroke-width="1.15" opacity="0.42" />

        <path data-graph-path d="M134 166 L 116 126" stroke-width="1.2" opacity="0.5" />
        <path data-graph-path d="M134 166 L 76 210" stroke-width="1.2" opacity="0.45" />
        <path data-graph-path d="M116 126 L 78 106" stroke-width="1.1" opacity="0.4" />

        <path data-graph-path d="M134 254 L 116 294" stroke-width="1.2" opacity="0.5" />
        <path data-graph-path d="M134 254 L 76 210" stroke-width="1.2" opacity="0.45" />
        <path data-graph-path d="M116 294 L 78 314" stroke-width="1.1" opacity="0.4" />

        <path data-graph-path d="M210 296 L 210 342" stroke-width="1.2" opacity="0.5" />
        <path data-graph-path d="M210 296 L 164 332" stroke-width="1.15" opacity="0.42" />
        <path data-graph-path d="M210 296 L 256 332" stroke-width="1.15" opacity="0.42" />

        <path data-graph-path d="M286 254 L 304 294" stroke-width="1.2" opacity="0.5" />
        <path data-graph-path d="M286 254 L 344 210" stroke-width="1.2" opacity="0.45" />
        <path data-graph-path d="M304 294 L 342 314" stroke-width="1.1" opacity="0.4" />

        <path data-graph-path d="M286 166 L 304 126" stroke-width="1.2" opacity="0.5" />
        <path data-graph-path d="M286 166 L 344 210" stroke-width="1.2" opacity="0.45" />
        <path data-graph-path d="M304 126 L 342 106" stroke-width="1.1" opacity="0.4" />
      </g>

      <!-- Cross-Bracing Chords -->
      <g data-graph-layer="chord">
        <path data-graph-flow data-graph-path d="M134 166 L 286 166" stroke-width="1" stroke-dasharray="3 4" opacity="0.28" />
        <path data-graph-flow data-graph-path d="M134 254 L 286 254" stroke-width="1" stroke-dasharray="3 4" opacity="0.28" />
        <path data-graph-path d="M76 210 L 46 210" stroke-width="1.1" opacity="0.38" />
        <path data-graph-path d="M344 210 L 374 210" stroke-width="1.1" opacity="0.38" />
      </g>
    </g>

    <!-- Central Pulse Waves -->
    <circle
      data-graph-pulse
      cx="210"
      cy="210"
      r="18"
      stroke="#A8B9FF"
      stroke-width="1.5"
      opacity="0"
    />
    <circle
      data-graph-pulse
      cx="210"
      cy="210"
      r="28"
      stroke="#A8B9FF"
      stroke-width="1"
      opacity="0"
    />

    <!-- Structural Rings on Key Hub & Cluster Nodes -->
    <g fill="#F5F4EF" stroke="#A8B9FF" stroke-width="1.5">
      <circle data-graph-ring cx="210" cy="210" r="18" />
      <circle data-graph-ring cx="210" cy="124" r="10" />
      <circle data-graph-ring cx="134" cy="166" r="10" />
      <circle data-graph-ring cx="134" cy="254" r="10" />
      <circle data-graph-ring cx="210" cy="296" r="10" />
      <circle data-graph-ring cx="286" cy="254" r="10" />
      <circle data-graph-ring cx="286" cy="166" r="10" />
    </g>

    <!-- Nodes (27 Total: 1 Hub, 6 Ringed Clusters, 8 Perimeter, 12 Outer Notes) -->
    <g fill="#A8B9FF">
      <!-- Central Hub -->
      <circle data-graph-node cx="210" cy="210" r="8" />

      <!-- Primary Ringed Cluster Nodes -->
      <circle data-graph-node cx="210" cy="124" r="5" />
      <circle data-graph-node cx="134" cy="166" r="5" />
      <circle data-graph-node cx="134" cy="254" r="5" />
      <circle data-graph-node cx="210" cy="296" r="5" />
      <circle data-graph-node cx="286" cy="254" r="5" />
      <circle data-graph-node cx="286" cy="166" r="5" />

      <!-- Secondary Perimeter Nodes -->
      <circle data-graph-node cx="210" cy="78" r="4.5" />
      <circle data-graph-node cx="116" cy="126" r="4.5" />
      <circle data-graph-node cx="76" cy="210" r="4.8" />
      <circle data-graph-node cx="116" cy="294" r="4.5" />
      <circle data-graph-node cx="210" cy="342" r="4.5" />
      <circle data-graph-node cx="304" cy="294" r="4.5" />
      <circle data-graph-node cx="344" cy="210" r="4.8" />
      <circle data-graph-node cx="304" cy="126" r="4.5" />

      <!-- Outer Satellite Note Nodes -->
      <circle data-graph-node cx="164" cy="88" r="3.5" />
      <circle data-graph-node cx="256" cy="88" r="3.5" />
      <circle data-graph-node cx="78" cy="106" r="3.5" />
      <circle data-graph-node cx="46" cy="210" r="3.5" />
      <circle data-graph-node cx="78" cy="314" r="3.5" />
      <circle data-graph-node cx="164" cy="332" r="3.5" />
      <circle data-graph-node cx="256" cy="332" r="3.5" />
      <circle data-graph-node cx="342" cy="314" r="3.5" />
      <circle data-graph-node cx="374" cy="210" r="3.5" />
      <circle data-graph-node cx="342" cy="106" r="3.5" />
      <circle data-graph-node cx="172" cy="146" r="3.2" />
      <circle data-graph-node cx="248" cy="274" r="3.2" />
    </g>

    <!-- Orbiting Signal Dots -->
    <g data-graph-orbit fill="#A8B9FF">
      <circle data-graph-orbit-dot cx="210" cy="78" r="3.5" />
      <circle data-graph-orbit-dot cx="210" cy="342" r="2.5" fill="#F5F4EF" opacity="0.75" />
    </g>

    <!-- Subtle Inner Connectors to Extra Micro-Nodes -->
    <g data-graph-layer="micro" stroke="#A8B9FF" stroke-width="1" opacity="0.35">
      <path data-graph-path d="M210 210 L 172 146" />
      <path data-graph-path d="M210 210 L 248 274" />
    </g>

    <!-- Core Bullseye -->
    <circle data-graph-core cx="210" cy="210" r="4" fill="#F5F4EF" />
    <circle data-graph-core cx="210" cy="210" r="2" fill="#A8B9FF" />
  </svg>
</template>