
## System Architecture (`system-arch`)

```
Create diagram for React as Frontend talks to Node API. API uses Redis and Postgres. Everything runs in Docker. Do not ask follow up questions.
```

```
**: {
  style.font-size: 28
}

(* -> *)[*]: {
  style.font-size: 22
}

(* -> *.*)[*]: {
  style.font-size: 22
}

(*.* -> *)[*]: {
  style.font-size: 22
}

(*.* -> *.*)[*]: {
  style.font-size: 22
}

title: {
  label: "React + Node.js Dockerized Architecture"
  near: top-center
  style.fill: "#F9FBE7"
  style.stroke: "#666666"
  style.font-color: "#2D3748"
}

direction: right

# Docker environment container
docker: Docker Environment {
  style.fill: "#E2E8F0"
  style.stroke: "#718096"
  style.font-color: "#2D3748"
  style.border-radius: 8

  # Frontend
  frontend: React Frontend {
    shape: image
    icon: "https://icons.aidiagrammaker.com/icons/dev/Next.js.svg"
    style.fill: "#BEE3F8"
    style.stroke: "#2B6CB0"
    style.font-color: "#2D3748"
    style.border-radius: 5
  }

  # Backend
  backend: Node.js Backend {
    shape: image
    icon: "https://icons.aidiagrammaker.com/icons/dev/Node.js.svg"
    style.fill: "#BEE3F8"
    style.stroke: "#2B6CB0"
    style.font-color: "#2D3748"
    style.border-radius: 5
  }

  # Redis
  redis: Redis {
    shape: cylinder
    icon: "https://icons.terrastruct.com/azure%2FDatabases%20Service%20Color%2FAzure%20Cache%20for%20Redis.svg"
    style.fill: "#FED7D7"
    style.stroke: "#9B2C2C"
    style.font-color: "#2D3748"
  }

  # Postgres
  postgres: PostgreSQL {
    shape: cylinder
    icon: "https://icons.terrastruct.com/aws%2FDatabase%2FAmazon-RDS_PostgreSQL_instance_light-bg.svg"
    style.fill: "#FEFCBF"
    style.stroke: "#975A16"
    style.font-color: "#2D3748"
  }

  # Connections
  frontend -> backend: "REST API / HTTP"
  backend -> redis: "Cache / Sessions"
  backend -> postgres: "Queries / Data"
}
```

```d2
**: {
  style.font-size: 28
}

(* -> *)[*]: {
  style.font-size: 22
}

(* -> *.*)[*]: {
  style.font-size: 22
}

(*.* -> *)[*]: {
  style.font-size: 22
}

(*.* -> *.*)[*]: {
  style.font-size: 22
}

title: {
  label: "React + Node.js Dockerized Architecture"
  near: top-center
  style.fill: "#F9FBE7"
  style.stroke: "#666666"
  style.font-color: "#2D3748"
}

direction: right

# Docker environment container
docker: Docker Environment {
  style.fill: "#E2E8F0"
  style.stroke: "#718096"
  style.font-color: "#2D3748"
  style.border-radius: 8

  # Frontend
  frontend: React Frontend {
    shape: image
    icon: "https://icons.aidiagrammaker.com/icons/dev/Next.js.svg"
    style.fill: "#BEE3F8"
    style.stroke: "#2B6CB0"
    style.font-color: "#2D3748"
    style.border-radius: 5
  }

  # Backend
  backend: Node.js Backend {
    shape: image
    icon: "https://icons.aidiagrammaker.com/icons/dev/Node.js.svg"
    style.fill: "#BEE3F8"
    style.stroke: "#2B6CB0"
    style.font-color: "#2D3748"
    style.border-radius: 5
  }

  # Redis
  redis: Redis {
    shape: cylinder
    icon: "https://icons.terrastruct.com/azure%2FDatabases%20Service%20Color%2FAzure%20Cache%20for%20Redis.svg"
    style.fill: "#FED7D7"
    style.stroke: "#9B2C2C"
    style.font-color: "#2D3748"
  }

  # Postgres
  postgres: PostgreSQL {
    shape: cylinder
    icon: "https://icons.terrastruct.com/aws%2FDatabase%2FAmazon-RDS_PostgreSQL_instance_light-bg.svg"
    style.fill: "#FEFCBF"
    style.stroke: "#975A16"
    style.font-color: "#2D3748"
  }

  # Connections
  frontend -> backend: "REST API / HTTP"
  backend -> redis: "Cache / Sessions"
  backend -> postgres: "Queries / Data"
}
```
## OAuth Sequence (`oauth-sequence`)

```
Draw a sequence diagram showing how a user logs in using OAuth. Do not ask follow up questions.
```

```
**: {
  style.font-size: 28
}

(* -> *)[*]: {
  style.font-size: 26
}

(* -> *.*)[*]: {
  style.font-size: 26
}

(*.* -> *)[*]: {
  style.font-size: 26
}

(*.* -> *.*)[*]: {
  style.font-size: 26
}

shape: sequence_diagram

Browser: {
  shape: rectangle
  icon: "https://icons.aidiagrammaker.com/icons/dev/Chrome.svg"
  style.fill: "#BEE3F8"
  style.stroke: "#2B6CB0"
  style.font-color: "#2D3748"
}

User: {
  shape: rectangle
  icon: "https://icons.aidiagrammaker.com/icons/essentials/user-service.svg"
  style.fill: "#BEE3F8"
  style.stroke: "#2B6CB0"
  style.font-color: "#2D3748"
  label: "Person"
}

AuthServer: {
  shape: rectangle
  icon: "https://icons.terrastruct.com/aws%2F_General%2FTraditional-server_light-bg.svg"
  style.fill: "#E9D8FD"
  style.stroke: "#553C9A"
  style.font-color: "#2D3748"
}

AppServer: {
  shape: rectangle
  icon: "https://icons.aidiagrammaker.com/icons/essentials/server-system.svg"
  style.fill: "#C6F6D5"
  style.stroke: "#276749"
  style.font-color: "#2D3748"
}

ResourceServer: {
  shape: rectangle
  icon: "https://icons.terrastruct.com/azure%2FGeneral%20Service%20Icons%2FResource%20Groups.svg"
  style.fill: "#FEFCBF"
  style.stroke: "#975A16"
  style.font-color: "#2D3748"
}

User -> Browser: "1. Click Login with OAuth"
Browser -> AuthServer: "2. Redirect with client_id, redirect_uri, scope, state"
AuthServer -> User: "3. Show login and consent page"
User -> AuthServer: "4. Enter credentials and grant permission"
AuthServer -> Browser: "5. Redirect to redirect_uri with authorization code"
Browser -> AppServer: "6. Send authorization code"
AppServer -> AuthServer: "7. Exchange code with client_id and client_secret"
AuthServer -> AppServer: "8. Return access_token and refresh_token"
AppServer -> ResourceServer: "9. GET user profile with Bearer access_token"
ResourceServer -> AppServer: "10. Return user profile data"
AppServer -> Browser: "11. Create session and set session cookie"
Browser -> User: "12. Show logged-in dashboard"
```

```d2
**: {
  style.font-size: 28
}

(* -> *)[*]: {
  style.font-size: 26
}

(* -> *.*)[*]: {
  style.font-size: 26
}

(*.* -> *)[*]: {
  style.font-size: 26
}

(*.* -> *.*)[*]: {
  style.font-size: 26
}

shape: sequence_diagram

Browser: {
  shape: rectangle
  icon: "https://icons.aidiagrammaker.com/icons/dev/Chrome.svg"
  style.fill: "#BEE3F8"
  style.stroke: "#2B6CB0"
  style.font-color: "#2D3748"
}

User: {
  shape: rectangle
  icon: "https://icons.aidiagrammaker.com/icons/essentials/user-service.svg"
  style.fill: "#BEE3F8"
  style.stroke: "#2B6CB0"
  style.font-color: "#2D3748"
  label: "Person"
}

AuthServer: {
  shape: rectangle
  icon: "https://icons.terrastruct.com/aws%2F_General%2FTraditional-server_light-bg.svg"
  style.fill: "#E9D8FD"
  style.stroke: "#553C9A"
  style.font-color: "#2D3748"
}

AppServer: {
  shape: rectangle
  icon: "https://icons.aidiagrammaker.com/icons/essentials/server-system.svg"
  style.fill: "#C6F6D5"
  style.stroke: "#276749"
  style.font-color: "#2D3748"
}

ResourceServer: {
  shape: rectangle
  icon: "https://icons.terrastruct.com/azure%2FGeneral%20Service%20Icons%2FResource%20Groups.svg"
  style.fill: "#FEFCBF"
  style.stroke: "#975A16"
  style.font-color: "#2D3748"
}

User -> Browser: "1. Click Login with OAuth"
Browser -> AuthServer: "2. Redirect with client_id, redirect_uri, scope, state"
AuthServer -> User: "3. Show login and consent page"
User -> AuthServer: "4. Enter credentials and grant permission"
AuthServer -> Browser: "5. Redirect to redirect_uri with authorization code"
Browser -> AppServer: "6. Send authorization code"
AppServer -> AuthServer: "7. Exchange code with client_id and client_secret"
AuthServer -> AppServer: "8. Return access_token and refresh_token"
AppServer -> ResourceServer: "9. GET user profile with Bearer access_token"
ResourceServer -> AppServer: "10. Return user profile data"
AppServer -> Browser: "11. Create session and set session cookie"
Browser -> User: "12. Show logged-in dashboard"
```


## Login Flowchart (`login-flow`)

```
Create a flowchart for Simple login flow: User enters credentials in Login Page. If success, route to Home Page. If failure, Show Error Message, then send back to Login Page to retry. Use appropriate colors for connections.
```

```
**: {
  style.font-size: 28
}

(* -> *)[*]: {
  style.font-size: 26
}

(* -> *.*)[*]: {
  style.font-size: 26
}

(*.* -> *)[*]: {
  style.font-size: 26
}

(*.* -> *.*)[*]: {
  style.font-size: 26
}

direction: down

title: {
  label: Simple Login Flow
  near: top-center
  style.fill: "#FFFAE6"
  style.stroke: "#D9D8D4"
  style.font-color: "#403E41"
}

user: "User" {
  shape: image
  icon: "https://icons.aidiagrammaker.com/icons/essentials/user-service.svg"
  style.fill: "#F5EDFF"
  style.stroke: "#9C4DCC"
  style.font-color: "#403E41"
}

login_page: "Login Page" {
  shape: rectangle
  icon: "https://icons.aidiagrammaker.com/icons/essentials/login.svg"
  style.fill: "#F5EDFF"
  style.stroke: "#9C4DCC"
  style.font-color: "#403E41"
  style.border-radius: 6
}

enter_credentials: "Enter Credentials" {
  shape: parallelogram
  style.fill: "#FFF3E6"
  style.stroke: "#D4750A"
  style.font-color: "#403E41"
}

auth_check: "Authentication\nSuccessful?" {
  shape: diamond
  style.fill: "#FFFAE6"
  style.stroke: "#BD8E00"
  style.font-color: "#403E41"
}

home_page: "Home Page" {
  shape: rectangle
  icon: "https://icons.aidiagrammaker.com/icons/essentials/home-page.svg"
  style.fill: "#EDFFF0"
  style.stroke: "#4BA12B"
  style.font-color: "#403E41"
  style.border-radius: 6
  style.shadow: true
}

error_message: "Show Error Message" {
  shape: rectangle
  style.fill: "#FFF0F3"
  style.stroke: "#E5174A"
  style.font-color: "#403E41"
  style.border-radius: 6
}

user -> login_page: "visits" {
  style.stroke: "#9C4DCC"
}

login_page -> enter_credentials: "prompts" {
  style.stroke: "#D4750A"
}

enter_credentials -> auth_check: "submits" {
  style.stroke: "#BD8E00"
}

auth_check -> home_page: "Yes" {
  style.stroke: "#4BA12B"
  style.stroke-width: 2
}

auth_check -> error_message: "No" {
  style.stroke: "#E5174A"
  style.stroke-width: 2
}

error_message -> login_page: "retry" {
  style.stroke: "#E5174A"
  style.stroke-dash: 4
}
```

```d2
**: {
  style.font-size: 28
}

(* -> *)[*]: {
  style.font-size: 26
}

(* -> *.*)[*]: {
  style.font-size: 26
}

(*.* -> *)[*]: {
  style.font-size: 26
}

(*.* -> *.*)[*]: {
  style.font-size: 26
}

direction: down

title: {
  label: Simple Login Flow
  near: top-center
  style.fill: "#FFFAE6"
  style.stroke: "#D9D8D4"
  style.font-color: "#403E41"
}

user: "User" {
  shape: image
  icon: "https://icons.aidiagrammaker.com/icons/essentials/user-service.svg"
  style.fill: "#F5EDFF"
  style.stroke: "#9C4DCC"
  style.font-color: "#403E41"
}

login_page: "Login Page" {
  shape: rectangle
  icon: "https://icons.aidiagrammaker.com/icons/essentials/login.svg"
  style.fill: "#F5EDFF"
  style.stroke: "#9C4DCC"
  style.font-color: "#403E41"
  style.border-radius: 6
}

enter_credentials: "Enter Credentials" {
  shape: parallelogram
  style.fill: "#FFF3E6"
  style.stroke: "#D4750A"
  style.font-color: "#403E41"
}

auth_check: "Authentication\nSuccessful?" {
  shape: diamond
  style.fill: "#FFFAE6"
  style.stroke: "#BD8E00"
  style.font-color: "#403E41"
}

home_page: "Home Page" {
  shape: rectangle
  icon: "https://icons.aidiagrammaker.com/icons/essentials/home-page.svg"
  style.fill: "#EDFFF0"
  style.stroke: "#4BA12B"
  style.font-color: "#403E41"
  style.border-radius: 6
  style.shadow: true
}

error_message: "Show Error Message" {
  shape: rectangle
  style.fill: "#FFF0F3"
  style.stroke: "#E5174A"
  style.font-color: "#403E41"
  style.border-radius: 6
}

user -> login_page: "visits" {
  style.stroke: "#9C4DCC"
}

login_page -> enter_credentials: "prompts" {
  style.stroke: "#D4750A"
}

enter_credentials -> auth_check: "submits" {
  style.stroke: "#BD8E00"
}

auth_check -> home_page: "Yes" {
  style.stroke: "#4BA12B"
  style.stroke-width: 2
}

auth_check -> error_message: "No" {
  style.stroke: "#E5174A"
  style.stroke-width: 2
}

error_message -> login_page: "retry" {
  style.stroke: "#E5174A"
  style.stroke-dash: 4
}
```

## ER Diagram (`er-blog`)

```
Generate an ER diagram for a blogging platform with users, posts, comments, tags. Just use absolutely minimal number of fields. Do not ask follow up questions.
```

```
**: {
  style.font-size: 24
}

(* -> *)[*]: {
  style.font-size: 22
}

(* -> *.*)[*]: {
  style.font-size: 22
}

(*.* -> *)[*]: {
  style.font-size: 22
}

(*.* -> *.*)[*]: {
  style.font-size: 22
}

title: {
  label: |md
    # Blogging System ERD
    *Entity Relationship Diagram showing database structure*
  |
  near: top-center
  style.fill: "#F9FBE7"
  style.stroke: "#666666"
}

# Define entities as SQL tables
users: {
  shape: sql_table
  style.fill: "#0A0F25"
  id: int {constraint: primary_key}
  username: varchar(50) {constraint: unique}
  email: varchar(255) {constraint: unique}
  password_hash: varchar(255)
  first_name: varchar(100)
  last_name: varchar(100)
  created_at: timestamp
  updated_at: timestamp
}

posts: {
  shape: sql_table
  style.fill: "#0A0F25"
  id: int {constraint: primary_key}
  title: varchar(255)
  content: text
  slug: varchar(255) {constraint: unique}
  status: enum('draft', 'published')
  user_id: int {constraint: foreign_key}
  published_at: timestamp
  created_at: timestamp
  updated_at: timestamp
}

comments: {
  shape: sql_table
  style.fill: "#0A0F25"
  id: int {constraint: primary_key}
  content: text
  post_id: int {constraint: foreign_key}
  user_id: int {constraint: foreign_key}
  created_at: timestamp
  updated_at: timestamp
}

tags: {
  shape: sql_table
  style.fill: "#0A0F25"
  id: int {constraint: primary_key}
  name: varchar(100) {constraint: unique}
  slug: varchar(100) {constraint: unique}
  created_at: timestamp
}

post_tags: {
  shape: sql_table
  style.fill: "#0A0F25"
  post_id: int {constraint: foreign_key}
  tag_id: int {constraint: foreign_key}
  created_at: timestamp
}

# Define relationships with cardinality only
users -> posts: "1:N"
users -> comments: "1:N"
posts -> comments: "1:N"
posts -> post_tags: "1:N"
tags -> post_tags: "1:N"

# Add notes about the system
notes: {
  label: |md
    **Key Relationships:**
    - Users can write multiple posts (1:N)
    - Users can comment on multiple posts (1:N)
    - Posts can have multiple comments (1:N)
    - Posts can have multiple tags (M:N via junction table)
    - Tags can be applied to multiple posts (M:N)
    
    **Business Rules:**
    - Posts have draft/published status
    - Slugs are unique for SEO-friendly URLs
    - Junction table handles many-to-many tag relationships
  |
  near: bottom-right
  style.fill: "#FFEBEE"
  style.stroke: "#666666"
}

direction: down
```

```d2

**: {
  style.font-size: 24
}

(* -> *)[*]: {
  style.font-size: 22
}

(* -> *.*)[*]: {
  style.font-size: 22
}

(*.* -> *)[*]: {
  style.font-size: 22
}

(*.* -> *.*)[*]: {
  style.font-size: 22
}

title: {
  label: |md
    # Blogging System ERD
    *Entity Relationship Diagram showing database structure*
  |
  near: top-center
  style.fill: "#F9FBE7"
  style.stroke: "#666666"
}

# Define entities as SQL tables
users: {
  shape: sql_table
  style.fill: "#0A0F25"
  id: int {constraint: primary_key}
  username: varchar(50) {constraint: unique}
  email: varchar(255) {constraint: unique}
  password_hash: varchar(255)
  first_name: varchar(100)
  last_name: varchar(100)
  created_at: timestamp
  updated_at: timestamp
}

posts: {
  shape: sql_table
  style.fill: "#0A0F25"
  id: int {constraint: primary_key}
  title: varchar(255)
  content: text
  slug: varchar(255) {constraint: unique}
  status: enum('draft', 'published')
  user_id: int {constraint: foreign_key}
  published_at: timestamp
  created_at: timestamp
  updated_at: timestamp
}

comments: {
  shape: sql_table
  style.fill: "#0A0F25"
  id: int {constraint: primary_key}
  content: text
  post_id: int {constraint: foreign_key}
  user_id: int {constraint: foreign_key}
  created_at: timestamp
  updated_at: timestamp
}

tags: {
  shape: sql_table
  style.fill: "#0A0F25"
  id: int {constraint: primary_key}
  name: varchar(100) {constraint: unique}
  slug: varchar(100) {constraint: unique}
  created_at: timestamp
}

post_tags: {
  shape: sql_table
  style.fill: "#0A0F25"
  post_id: int {constraint: foreign_key}
  tag_id: int {constraint: foreign_key}
  created_at: timestamp
}

# Define relationships with cardinality only
users -> posts: "1:N"
users -> comments: "1:N"
posts -> comments: "1:N"
posts -> post_tags: "1:N"
tags -> post_tags: "1:N"

# Add notes about the system
notes: {
  label: |md
    **Key Relationships:**
    - Users can write multiple posts (1:N)
    - Users can comment on multiple posts (1:N)
    - Posts can have multiple comments (1:N)
    - Posts can have multiple tags (M:N via junction table)
    - Tags can be applied to multiple posts (M:N)
    
    **Business Rules:**
    - Posts have draft/published status
    - Slugs are unique for SEO-friendly URLs
    - Junction table handles many-to-many tag relationships
  |
  near: bottom-right
  style.fill: "#FFEBEE"
  style.stroke: "#666666"
}

direction: down
```


## UML Class Diagram (`uml-class`)

```
Create a UML class diagram for a instagram like social media platform with User, Post, Comment, Story Follow classes with their attributes and relationships. Do not ask follow up questions.
```

```
**: {
  style.font-size: 20
}

(* -> *)[*]: {
  style.font-size: 18
}

(* -> *.*)[*]: {
  style.font-size: 18
}

(*.* -> *)[*]: {
  style.font-size: 18
}

(*.* -> *.*)[*]: {
  style.font-size: 18
}


title: {
  label: |md
    # Social Media Platform Class Diagram
    *Instagram-like application structure*
  |
  near: top-center
  style.fill: "#F9FBE7"
  style.stroke: "#666666"
}

User: {
  shape: class
  
  # Attributes
  +userId: string
  +username: string
  +email: string
  +passwordHash: string
  +bio: string
  +profilePicture: string
  
  # Methods
  +login(): bool
  +logout(): void
  +updateProfile(): void
  +changePassword(): bool
}

Post: {
  shape: class
  
  # Attributes
  +postId: string
  +caption: string
  +imageUrl: string
  +timestamp: DateTime
  +likesCount: int
  
  # Methods
  +create(): bool
  +edit(): bool
  +delete(): bool
  +like(): void
  +unlike(): void
}

Comment: {
  shape: class
  
  # Attributes
  +commentId: string
  +text: string
  +timestamp: DateTime
  
  # Methods
  +addComment(): bool
  +editComment(): bool
  +deleteComment(): bool
}

Follow: {
  shape: class
  
  # Attributes
  +followId: string
  +followDate: DateTime
  
  # Methods
  +follow(): bool
  +unfollow(): bool
}

Story: {
  shape: class
  
  # Attributes
  +storyId: string
  +mediaUrl: string
  +expiryTime: DateTime
  +viewCount: int
  
  # Methods
  +post(): bool
  +view(): void
  +delete(): bool
}

# Relationships
User -> Post: "creates (1:many)"
User -> Comment: "writes (1:many)"
User -> Follow: "initiates (1:many)"
User -> Story: "posts (1:many)"
Post -> Comment: "has (1:many)"
Follow -> User: "follows (many:1)"

# Layout
direction: right
```

```d2
**: {
  style.font-size: 20
}

(* -> *)[*]: {
  style.font-size: 18
}

(* -> *.*)[*]: {
  style.font-size: 18
}

(*.* -> *)[*]: {
  style.font-size: 18
}

(*.* -> *.*)[*]: {
  style.font-size: 18
}


title: {
  label: |md
    # Social Media Platform Class Diagram
    *Instagram-like application structure*
  |
  near: top-center
  style.fill: "#F9FBE7"
  style.stroke: "#666666"
}

User: {
  shape: class
  
  # Attributes
  +userId: string
  +username: string
  +email: string
  +passwordHash: string
  +bio: string
  +profilePicture: string
  
  # Methods
  +login(): bool
  +logout(): void
  +updateProfile(): void
  +changePassword(): bool
}

Post: {
  shape: class
  
  # Attributes
  +postId: string
  +caption: string
  +imageUrl: string
  +timestamp: DateTime
  +likesCount: int
  
  # Methods
  +create(): bool
  +edit(): bool
  +delete(): bool
  +like(): void
  +unlike(): void
}

Comment: {
  shape: class
  
  # Attributes
  +commentId: string
  +text: string
  +timestamp: DateTime
  
  # Methods
  +addComment(): bool
  +editComment(): bool
  +deleteComment(): bool
}

Follow: {
  shape: class
  
  # Attributes
  +followId: string
  +followDate: DateTime
  
  # Methods
  +follow(): bool
  +unfollow(): bool
}

Story: {
  shape: class
  
  # Attributes
  +storyId: string
  +mediaUrl: string
  +expiryTime: DateTime
  +viewCount: int
  
  # Methods
  +post(): bool
  +view(): void
  +delete(): bool
}

# Relationships
User -> Post: "creates (1:many)"
User -> Comment: "writes (1:many)"
User -> Follow: "initiates (1:many)"
User -> Story: "posts (1:many)"
Post -> Comment: "has (1:many)"
Follow -> User: "follows (many:1)"

# Layout
direction: right
```