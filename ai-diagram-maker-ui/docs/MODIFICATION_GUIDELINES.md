# D2MCP Natural Language Modification Guidelines

This document provides a comprehensive guide to what natural language modifications are possible with D2 diagrams using the D2MCP server. Understanding these capabilities will help users make effective requests and know what operations are supported.

## Overview

D2MCP provides 10 MCP tools that enable both complete diagram creation and incremental modifications through natural language requests. The system supports two main workflows:

1. **Complete Diagram Creation**: Using D2 syntax to create full diagrams at once
2. **Incremental Building**: Using Oracle API tools to build and modify diagrams step-by-step

## Available Tools Summary

| Tool | Purpose | Use Case |
|------|---------|----------|
| `d2_create` | Create new diagrams | Starting point for all diagrams |
| `d2_oracle_create` | Add shapes/connections | Building incrementally |
| `d2_oracle_set` | Modify properties | Styling and attributes |
| `d2_oracle_delete` | Remove elements | Cleanup and refactoring |
| `d2_oracle_move` | Reorganize structure | Hierarchy changes |
| `d2_oracle_rename` | Change identifiers | Naming improvements |
| `d2_oracle_get_info` | Inspect elements | Understanding structure |
| `d2_oracle_serialize` | Get D2 text | Export current state |
| `d2_export` | Render diagrams | Visual output |
| `d2_save` | Save to files | Persistence |

---

## ✅ SUPPORTED Natural Language Modifications

### 1. **Creating Elements**

**What Works:**
- "Add a server shape"
- "Create a database cylinder" 
- "Add a user person shape"
- "Create a connection from server to database"
- "Add a container called System"
- "Create nested elements inside containers"

**Examples:**
```
"Add a web server" → d2_oracle_create(key: "web_server")
"Connect the API to the database" → d2_oracle_create(key: "API -> database")
"Create a System container" → d2_oracle_create(key: "System")
"Add a cache inside the System" → d2_oracle_create(key: "System.cache")
```

### 2. **Shape Types and Styling**

**Supported Shape Types:**
- Basic: `rectangle`, `circle`, `diamond`, `oval`, `parallelogram`, `hexagon`
- Special: `cylinder`, `person`, `cloud`, `package`, `step`, `callout`
- Advanced: `sql_table`, `class`, `code`, `image`, `text`
- Sequence: `sequence_diagram` (for sequence diagrams)

**What Works:**
- "Make the database a cylinder shape"
- "Change the user to a person icon"
- "Set the server as a cloud"
- "Convert the table to sql_table format"
- "Make this a class diagram element"

**Examples:**
```
"Make database cylindrical" → d2_oracle_set(key: "database.shape", value: "cylinder")
"Change user to person icon" → d2_oracle_set(key: "user.shape", value: "person")
"Convert to SQL table" → d2_oracle_set(key: "users.shape", value: "sql_table")
```

### 3. **Visual Styling**

**Colors and Fills:**
- "Make the server blue"
- "Set the background to red"
- "Change the border color to green"
- "Make it transparent"

**Borders and Strokes:**
- "Add a thick border"
- "Make the connection dashed"
- "Remove the border"
- "Change line style to dotted"

**Examples:**
```
"Make server blue" → d2_oracle_set(key: "server.style.fill", value: "blue")
"Thick red border" → d2_oracle_set(key: "server.style.stroke", value: "red"); d2_oracle_set(key: "server.style.stroke-width", value: "3")
"Dashed connection" → d2_oracle_set(key: "server -> db.style.stroke-dash", value: "5")
```

### 4. **Labels and Text**

**What Works:**
- "Label the server as 'Web Server'"
- "Add tooltip text"
- "Change the connection label"
- "Add description text"

**Examples:**
```
"Label as Web Server" → d2_oracle_set(key: "server.label", value: "Web Server")
"Add tooltip" → d2_oracle_set(key: "server.tooltip", value: "Main web server")
"Label connection" → d2_oracle_set(key: "server -> db.label", value: "queries")
```

### 5. **SQL Table Structures**

**What Works:**
- "Add a column called 'id'"
- "Make id the primary key"
- "Add foreign key constraint"
- "Create table relationships"

**Examples:**
```
"Add id column as primary key" → 
  d2_oracle_set(key: "users.shape", value: "sql_table")
  d2_oracle_set(key: "users.id", value: "int |pk|")

"Add foreign key" → d2_oracle_set(key: "orders.user_id", value: "int |fk|")
```

### 6. **Class Diagrams**

**What Works:**
- "Add a method to the class"
- "Create private/public fields"
- "Add class inheritance"
- "Set class properties"

**Examples:**
```
"Add getName method" → d2_oracle_set(key: "User.+getName", value: "string")
"Private field" → d2_oracle_set(key: "User.-password", value: "string")
"Inheritance" → d2_oracle_create(key: "Employee -> Person")
```

### 7. **Hierarchical Organization**

**What Works:**
- "Move server into the Network container"
- "Group related components together"
- "Reorganize the diagram structure"
- "Create nested containers"

**Examples:**
```
"Move server to Network" → d2_oracle_move(key: "server", new_parent: "Network")
"Group databases" → d2_oracle_move(key: "db1", new_parent: "DatabaseCluster")
```

### 8. **Element Management**

**What Works:**
- "Delete the old server"
- "Remove unused connections"
- "Rename server to web_server"
- "Clean up the diagram"

**Examples:**
```
"Delete old server" → d2_oracle_delete(key: "old_server")
"Rename to web_server" → d2_oracle_rename(key: "server", new_name: "web_server")
```

### 9. **Sequence Diagrams**

**What Works:**
- "Create a sequence diagram"
- "Add actors and interactions"
- "Show message flow"
- "Group interactions"

**Examples:**
```
"Create auth sequence" → d2_create(content: "shape: sequence_diagram\nUser -> Auth: Login\nAuth -> DB: Validate")
```

### 10. **Connections and Arrows**

**What Works:**
- "Connect A to B"
- "Add bidirectional arrow"
- "Create one-way connection"
- "Label the connection"

**Examples:**
```
"Connect server to database" → d2_oracle_create(key: "server -> database")
"Bidirectional" → d2_oracle_set(key: "server -> db.style.double-border", value: "true")
```

### 11. **Advanced Features**

**Icons and Images:**
- "Add an icon to the server"
- "Set a custom image"
- "Use predefined icons"

**Markdown Content:**
- "Add markdown description"
- "Include formatted text"
- "Add code blocks"

**Examples:**
```
"Add icon" → d2_oracle_set(key: "server.icon", value: "https://example.com/icon.png")
"Markdown content" → d2_oracle_set(key: "server.label", value: "|md # Server\n**Main** server|")
```

---

## ❌ LIMITATIONS and Unsupported Operations

### 1. **Layout and Positioning**
- ❌ "Move the server to the top-left corner"
- ❌ "Align elements horizontally"
- ❌ "Set exact coordinates"
- ❌ "Adjust spacing between elements"

**Why:** D2 uses automatic layout algorithms. Manual positioning is limited.

### 2. **Complex Animations**
- ❌ "Animate the connection"
- ❌ "Add transitions between states"
- ❌ "Create interactive elements"

**Why:** D2 generates static diagrams, not interactive or animated content.

### 3. **Advanced Styling**
- ❌ "Add gradient fills"
- ❌ "Apply shadow effects"
- ❌ "Use custom fonts"
- ❌ "Add 3D effects"

**Why:** D2 has a specific styling system with predefined options.

### 4. **Multi-Board Operations**
- ❌ "Create multiple pages"
- ❌ "Link between diagrams"
- ❌ "Cross-diagram references"

**Why:** Current implementation focuses on single-board diagrams.

### 5. **Real-time Collaboration**
- ❌ "Share editing session"
- ❌ "Live collaboration"
- ❌ "Version control integration"

**Why:** MCP tools operate on individual diagram instances.

### 6. **External Data Integration**
- ❌ "Import from database"
- ❌ "Sync with external APIs"
- ❌ "Auto-update from data sources"

**Why:** Tools work with static diagram content only.

---

## 🎯 Best Practices for Natural Language Requests

### 1. **Be Specific About Elements**
✅ Good: "Make the user database cylindrical"
❌ Vague: "Change the shape"

### 2. **Use Clear Hierarchical References**
✅ Good: "Move the API server into the Backend container"
❌ Unclear: "Move it to the backend"

### 3. **Specify Exact Properties**
✅ Good: "Set the fill color to blue and border to red"
❌ Vague: "Make it colorful"

### 4. **Build Incrementally**
✅ Good: Start with basic shapes, then add styling and connections
❌ Complex: Try to create everything at once with complex requirements

### 5. **Check Before Modifying**
✅ Good: "Show me what's in the System container, then move the database there"
❌ Risky: Modify without understanding current structure

---

## 🔧 Workflow Recommendations

### For New Diagrams:
1. Start with `d2_create` (empty or with basic content)
2. Use `d2_oracle_create` to add main elements
3. Use `d2_oracle_set` to style and configure
4. Use `d2_oracle_move` to organize structure
5. Use `d2_export` to generate final output

### For Modifications:
1. Use `d2_oracle_get_info` to understand current state
2. Make targeted changes with appropriate Oracle tools
3. Use `d2_oracle_serialize` to see current D2 text
4. Export when satisfied with changes

### For Complex Diagrams:
1. Break into logical sections
2. Create containers first, then populate
3. Add connections after all elements exist
4. Apply styling as final step

---

## 📋 Quick Reference

### Common Shape Types:
- `rectangle`, `circle`, `diamond`, `cylinder`
- `person`, `cloud`, `package`
- `sql_table`, `class`, `sequence_diagram`

### Common Style Properties:
- `shape`: Element type
- `label`: Display text
- `style.fill`: Background color
- `style.stroke`: Border color
- `style.stroke-width`: Border thickness
- `tooltip`: Hover text

### Connection Syntax:
- `A -> B`: One-way connection
- `A -- B`: Undirected connection
- `A <-> B`: Bidirectional connection

### Color Options:
- Named colors: `red`, `blue`, `green`, `yellow`, `purple`, `orange`
- Hex codes: `#FF5733`, `#3498DB`
- Transparency: `transparent`

---

This guide should help users understand what's possible with D2MCP and how to phrase their requests for the best results. The key is being specific about what you want to modify and understanding the incremental nature of the Oracle API tools.
