# **2\. Detailed Proof of Concept Overview**

> Original design proposal. For shipped features and limitations, start with the [local workflow](LOCAL_WORKFLOW.md).

# **AutoSlicer**

## **Project Concept**

**AutoSlicer** is a separate desktop companion app for OrcaSlicer. The app is designed to help users create **model-specific, AI-optimized Orca-ready `.3mf` project files** without manually adjusting hundreds of slicer settings.

AutoSlicer is not meant to replace OrcaSlicer. It is not a full slicer and should not be an OrcaSlicer fork. Instead, it works as a smart preparation tool before the user opens the project in OrcaSlicer.

AutoSlicer connects to the user’s existing OrcaSlicer setup, reads the user’s available printer, nozzle, filament, process, and bed plate profiles, and uses those as the foundation for optimization. It then analyzes the uploaded 3D model, lets the user view and orient the model in a basic 3D workspace, asks the user what the print is for, collects any missing information, applies the user’s saved preferences and Manual Overrides, and generates a custom `.3mf` file for that specific model.

The final file opens directly in OrcaSlicer, where the user can review, slice, and print it.

AutoSlicer should only generate Orca-ready `.3mf` files. It should not send prints directly to Bambu printers or any other printers. It should not bypass Bambu Connect, printer cloud systems, or restricted printer-control features.

The main purpose of AutoSlicer is to make advanced slicer optimization easier, smarter, and more personalized. Instead of forcing users to understand every setting manually, AutoSlicer acts like an expert AI print preparation assistant.

---

# **Main Purpose**

The purpose of AutoSlicer is to help users get better print results by automatically choosing slicer settings based on:

* The uploaded 3D model  
* The user’s selected model orientation, position, and scale  
* The user’s intended use case  
* The user’s OrcaSlicer printer setup  
* The selected material  
* The selected bed plate  
* The user’s personal preferences  
* The user’s Manual Overrides  
* Past print feedback  
* Local user-specific lessons  
* Global AI logic improvements when available

AutoSlicer should not create one universal “best profile.” That would not work well because every model has different needs.

Instead, AutoSlicer should create a **unique Orca-ready `.3mf` project for every model**.

For example, a display statue, a cosplay helmet, a functional bracket, and a print-in-place mechanism all require different slicer decisions. AutoSlicer should understand these differences and generate settings based on the actual purpose of the print.

---

# **Core Product Idea**

The basic idea is:

1. User agrees to the Privacy & AI Data Use Policy.  
2. User connects OrcaSlicer once.  
3. User uploads a model.  
4. User views the model in a basic 3D viewer.  
5. User moves, rotates, scales, or places the model on a face if needed.  
6. User chooses whether to keep their orientation or let AI choose orientation.  
7. User selects their Orca printer/material setup.  
8. User describes what the print is for.  
9. AutoSlicer asks follow-up questions only if needed.  
10. AutoSlicer applies user preferences and Manual Overrides.  
11. AI analyzes model and slicer settings.  
12. AutoSlicer validates all AI recommendations.  
13. AutoSlicer generates a custom Orca-ready `.3mf`.  
14. User opens the file directly in OrcaSlicer.  
15. User prints the model.  
16. User gives feedback after printing.  
17. AutoSlicer learns from the feedback.

This creates a complete loop from print preparation to feedback-based improvement.

---

# **Testing Phase Rule**

During the first development and testing phase, AutoSlicer should use **Mock / Rule-Based Mode only**.

This means:

* No real AI API calls  
* No real AI billing  
* No API credits used  
* No API key required  
* No real model dependency

The goal of the testing phase is to prove the workflow first:

Upload model

→ View model in 3D

→ Enter print goal

→ Ask missing questions

→ Generate mock setting decisions

→ Validate mock decisions

→ Show report

→ Save history

→ Collect feedback

Real AI provider integration should only be added after the app works correctly in Mock Mode.

Mock Mode should always remain available so AutoSlicer can be developed, tested, and demonstrated without spending money on API usage.

---

# **AI Model, Billing, and Integration Concept**

AutoSlicer should use a hybrid AI system.

The AI should help reason through user goals, model needs, slicer settings, feedback, and reports. However, the AI should not directly edit Orca profiles or directly modify `.3mf` project files on its own.

The correct flow should be:

1. AutoSlicer collects the user prompt, required parameters, model analysis, Orca setup, user preferences, Manual Overrides, and local learned preferences.  
2. The AI returns structured recommendations.  
3. The validation engine checks the recommendations.  
4. AutoSlicer applies only safe and allowed changes.  
5. The project generator creates the Orca-ready `.3mf`.

The AI should return structured JSON-like outputs such as:

{

  "orca\_key": "outer\_wall\_speed",

  "current\_value": "120",

  "recommended\_value": "60",

  "reason": "The user prioritized surface finish and the model has visible curved surfaces.",

  "confidence": 0.88,

  "influenced\_by": \["Best Surface Finish", "Max Detail"\]

}

AutoSlicer should be model-agnostic. This means the code should not be locked to one AI model or one AI provider. It should support an internal AI Provider Manager that can connect to different providers or modes.

AutoSlicer should support these AI modes:

1. **Managed Cloud AI Mode**  
   This is the default mode for normal users. Users pay for AI usage directly through AutoSlicer’s own billing, credit, or subscription system. AutoSlicer handles the API calls in the background.  
2. **Bring Your Own API Key Mode**  
   This is an advanced mode. Users can enter their own API key and select which models they want to use.  
3. **Mock / Rule-Based Mode**  
   This is used for local development, testing, and offline workflows. It should allow the UI and workflow to function without real API calls.  
4. **Future Local Model Mode**  
   This is a future option for users who want offline or local AI.

AutoSlicer should use one shared credit balance called something like:

**AutoSlicer Credits**

Every AI action should drain from the same balance based on actual AI usage, selected model, optimization depth, model complexity, and optional photo/model analysis.

Standard Optimization should use fewer credits.  
Deep Pass should use more credits because it analyzes more settings in more detail.  
Premium Deep Pass should use the most credits because it uses stronger models and more context.

AutoSlicer should track AI usage when possible, including:

* AI mode used  
* Model used  
* Optimization depth  
* Estimated token usage  
* Estimated AutoSlicer credits used  
* Estimated cost when available  
* Whether user used managed billing or their own API key

This information should be saved in the project history record.

---

# **Multi-Stage AI Optimization Pipeline**

AutoSlicer should use a multi-stage AI pipeline to reduce cost while keeping recommendation quality high.

The default pipeline should be:

Lower-Cost Intake Model

→ High-Intelligence Strategy Model

→ Lower-Cost Setting Value Model

→ Validation Engine

→ Optimization Report

→ Orca-ready 3MF

## **Stage 1: Lower-Cost Intake Model**

The first user-facing prompt should be handled by a lower-cost Intake Model.

This model should:

* Read the user’s prompt  
* Understand the basic print goal  
* Check if all required information categories are complete  
* Ask follow-up questions if anything is missing  
* Convert the user’s answers into structured fields

This model does not make final slicer decisions.

Recommended V1 model:

GPT-5 mini

Example output:

{

  "print\_purpose": "cosplay helmet",

  "main\_priority": "maximum surface quality",

  "material": "PLA",

  "bed\_plate": "textured PEI",

  "supports\_allowed": true,

  "support\_preference": "avoid support marks on visible exterior",

  "orientation\_permission": "AI can choose orientation",

  "optimization\_modes": \["Max Detail", "Best Surface Finish", "Low Failure Risk"\],

  "manual\_overrides": \[\],

  "ready\_for\_strategy\_pass": true

}

## **Stage 2: High-Intelligence Strategy Model**

Once the required information is complete, AutoSlicer should send the structured intake summary, model analysis, privacy mode, orientation preference, optimization modes, and Manual Overrides to a higher-intelligence Strategy Model.

The Strategy Model should decide:

* What kind of print this is  
* What matters most  
* What risks exist  
* Which setting groups matter  
* Which settings are likely to change  
* Which settings should be preserved  
* What tradeoffs should guide the optimization  
* Whether user orientation should be kept or changed if AI is allowed to choose orientation  
* Whether the model needs warnings before printing

Recommended V1 model for Standard Optimization:

GPT-5.4 mini

Example output:

{

  "print\_type": "cosplay\_prop",

  "primary\_goal": "surface\_quality",

  "secondary\_goals": \["support\_scar\_reduction", "low\_failure\_risk"\],

  "risk\_flags": \[

    "large visible curved surfaces",

    "support scarring risk",

    "long print time",

    "possible warping due to large footprint"

  \],

  "setting\_groups\_to\_focus": \[

    "layer\_strategy",

    "outer\_walls",

    "supports",

    "seam",

    "bed\_adhesion",

    "cooling"

  \],

  "strategy\_constraints": \[

    "Prioritize visible surface quality over print time.",

    "Avoid supports touching the exterior cosmetic face when possible.",

    "Use safer bed adhesion because this is a large print.",

    "Do not override user Manual Overrides."

  \]

}

## **Stage 3: Lower-Cost Setting Value Model**

After the Strategy Pass, AutoSlicer should switch back to a lower-cost Setting Value Model.

This model should:

* Follow the strategy plan  
* Use the Orca Setting Registry  
* Use current Orca values  
* Respect Manual Overrides  
* Use registry-defined evaluation tiers  
* Use Orca allowed ranges  
* Use safe ranges  
* Use dependencies and local learned preferences  
* Propose specific setting values

The Setting Value Model should not freely reinterpret the user’s entire print goal. It should follow the strategy created by the higher-intelligence model.

Recommended V1 model:

GPT-5 mini

Example output:

{

  "orca\_key": "outer\_wall\_speed",

  "current\_value": "120",

  "recommended\_value": "60",

  "decision": "CHANGE\_RECOMMENDED",

  "reason": "The Strategy Pass prioritized visible surface quality, and slower outer walls may reduce ringing on large curved surfaces.",

  "confidence": 0.86

}

## **Stage 4: Validation Engine**

The validation engine is AutoSlicer’s code, not the AI.

It should check:

* Orca allowed ranges from the registry  
* Safe ranges from the registry  
* Printer limits  
* Filament limits  
* Nozzle size  
* Bed plate  
* Manual Overrides  
* Unknown settings  
* Setting dependencies

The rule is:

AI recommends.

Validation approves.

AutoSlicer applies.

The AI should never be the final authority.

---

# **Recommended Model Use by Optimization Type**

## **Testing / Development**

Use:

MockProvider only

No real API usage should happen during testing unless explicitly enabled later.

## **Standard Optimization**

Recommended V1 setup:

Intake / follow-up questions: GPT-5 mini

Strategy Pass: GPT-5.4 mini

Setting Value Pass: GPT-5 mini

Report Generation: GPT-5 mini

Feedback Classification: GPT-5 mini

## **Deep Pass Optimization**

Recommended V1 setup:

Intake / follow-up questions: GPT-5 mini

Strategy Pass: GPT-5.4 mini or GPT-5.4

Setting Value Pass: GPT-5 mini or GPT-5.4 mini

Report Generation: GPT-5 mini

Feedback Classification: GPT-5 mini

Deep Pass should use more credits because it reviews more settings, loads more detailed descriptions, performs more dependency checks, and generates a longer report.

## **Max Plan / Premium Deep Pass**

Recommended setup:

Intake: GPT-5.4 mini or GPT-5.5

Strategy Pass: GPT-5.5

High-impact setting decisions: GPT-5.5

Low-risk repetitive setting values: GPT-5 mini or GPT-5.4 mini

Report Generation: GPT-5 mini or GPT-5.4 mini

Even on the Max Plan, the validation engine must remain the final authority.

Model names should be configurable because model availability and pricing can change.

---

# **Privacy & AI Data Use Policy**

AutoSlicer should include a **Privacy & AI Data Use Policy** that users must review and agree to during first-time setup.

This policy should also be available later under:

Settings → Privacy & AI Data Use

The purpose of this section is to clearly explain what data AutoSlicer may use, what may be sent to AI systems, what stays local, and what options users have.

AutoSlicer should not run cloud AI optimization until the user agrees to this policy.

---

## **Model Analysis Modes**

AutoSlicer should support two model analysis privacy modes.

## **1\. Full Model AI Analysis — Best Results**

This should be the recommended mode for best optimization quality.

In this mode, AutoSlicer may send the uploaded 3D model file, rendered model screenshots, or deeper model analysis data to the AI system so it can make better setting recommendations.

This helps the AI better understand:

* Model shape  
* Cosmetic surfaces  
* Overhangs  
* Bridges  
* Thin features  
* Small details  
* Orientation options  
* Support risk  
* Bed contact risk  
* Functional geometry  
* Print-in-place features

User-facing explanation:

Full Model AI Analysis gives AutoSlicer the most information about your model and may produce better optimization results.

## **2\. Text Summary Only — More Private**

This mode is for users who do not want the full model file sent to an AI system.

In this mode, AutoSlicer keeps the full 3D model file local. AutoSlicer analyzes the model locally and sends only a text-based summary to the AI.

Example text summary:

Model Summary:

\- Height: 180 mm

\- Bed contact area: small

\- Overhang risk: high

\- Bridge risk: medium

\- Thin wall risk: low

\- Large visible curved surfaces: yes

\- Detail level: high

\- Suggested concern: support scarring on cosmetic surfaces

User-facing explanation:

Text Summary Only keeps your full model file local. AutoSlicer sends only a text summary of the model to the AI. This may reduce optimization accuracy, but it protects the original model file.

Recommended default:

Full Model AI Analysis — Best Results

But AutoSlicer must clearly explain what this means before the user agrees.

---

## **Photo Feedback Privacy**

Photo feedback should always be optional.

AutoSlicer should not analyze uploaded photos with AI unless the user explicitly allows it.

Photos may include:

* The user’s room  
* Printer location  
* Desk or workspace  
* Personal objects  
* Failed print details

When a user uploads feedback photos, AutoSlicer should ask:

Analyze feedback photos with AI?

\[No, save photos locally only\]

\[Yes, analyze photos to improve recommendations\]

Photo analysis should be off by default unless the user enables it.

---

## **Feedback Sharing**

AutoSlicer should separate personal/local learning from optional shared learning.

## **Local Learning**

By default, feedback should be saved locally and used only to improve that user’s future recommendations.

Examples:

* User dislikes ironing  
* User’s Silk PLA strings often  
* User’s textured PEI plate needs stronger adhesion  
* User prefers stronger walls for brackets

## **Anonymous AI Logic Error Sharing**

If the user allows it, AutoSlicer may share anonymized AI logic mistakes to improve the system.

Examples:

* AI ignored a cosmetic face requirement  
* AI chose low infill for a load-bearing bracket  
* AI failed to ask an important follow-up question

## **Anonymous Feedback Sharing**

If the user allows broader feedback sharing, AutoSlicer may share anonymized print feedback to improve future AI behavior.

However:

* Raw model files should not be shared unless the user separately allows it.  
* Photos should not be shared unless the user separately allows it.  
* API keys should never be shared.  
* Personal information should not be included.

---

# **First-Time Setup: Connecting to OrcaSlicer**

When the user first opens AutoSlicer, they should see setup steps that include:

1. Privacy & AI Data Use agreement  
2. AI model analysis mode selection  
3. OrcaSlicer connection

The Orca connection step should include a button:

**Connect to OrcaSlicer**

The purpose of this step is to connect AutoSlicer to the user’s local OrcaSlicer installation.

AutoSlicer should detect or ask the user to locate:

* OrcaSlicer application path  
* OrcaSlicer configuration folder  
* Available printer profiles  
* Available nozzle variants  
* Available filament profiles  
* Available process profiles  
* Available bed plate or build plate options

The user should only need to do this once. After setup, AutoSlicer should remember the OrcaSlicer app path and configuration folder locally.

AutoSlicer should never overwrite, permanently modify, or corrupt the user’s original OrcaSlicer profiles. It should only read from the user’s setup and create new model-specific output files.

This is important because AutoSlicer should feel safe. Users should not worry that the AI will damage their existing Orca profiles.

---

# **OrcaSlicer Reference-Only Rule**

OrcaSlicer source files, profiles, and sample `.3mf` files may be provided to help understand interoperability.

They must be treated as **read-only references**.

AutoSlicer may inspect them to understand:

* Setting structures  
* Profile formats  
* Config behavior  
* `.3mf` project structure  
* How Orca stores printer, filament, process, and bed plate information

AutoSlicer must not:

* Copy OrcaSlicer source code  
* Modify OrcaSlicer source code  
* Build inside the OrcaSlicer repository  
* Depend on copied Orca code  
* Copy Orca branding, icons, logos, or exact UI

Prefer learning from exported profiles, config files, and sample `.3mf` files rather than copying or depending on Orca source code.

---

# **Selecting the Base Orca Setup**

After connecting to OrcaSlicer, AutoSlicer should scan the user’s available Orca profiles and let the user select the setup they want to use for the print.

The user should be able to select:

* Printer  
* Nozzle size / printer variant  
* Filament or material profile  
* Process profile  
* Bed plate / build surface

AutoSlicer should use this selected Orca setup as the base. Then it should apply model-specific changes on top of that setup.

The user should not need to manually type in printer details if Orca already has them. For example, if Orca already knows the user is using a Bambu Lab P1S with a 0.4 mm nozzle, AutoSlicer should be able to read and use that information.

This makes AutoSlicer easier to use and avoids rebuilding OrcaSlicer’s large library of printer and filament profiles.

---

# **Model Upload**

The user should be able to upload a 3D model file.

For the first version, AutoSlicer should support:

* `.stl`  
* `.3mf`

Later versions could support:

* `.step`  
* `.obj`

After the model is uploaded, AutoSlicer should analyze the model and display useful information.

AutoSlicer should show:

* File name  
* Model dimensions  
* Approximate volume  
* Estimated bed contact area  
* Whether the model is tall, thin, flat, large, small, detailed, or complex  
* Possible overhangs  
* Possible bridges  
* Possible thin walls  
* Possible tiny details  
* Poor bed contact risk  
* Unsupported areas  
* Possible orientation concerns

The goal is not necessarily to fully slice the model inside AutoSlicer. The goal is to collect enough model information to help the AI make better setting decisions before generating the Orca-ready `.3mf`.

---

# **3D Model Viewer and Basic Transform Tools**

AutoSlicer should include a basic 3D model viewer in the **New Project** workflow.

When the user uploads an STL or 3MF file, the model should appear in a simple 3D build-plate view so the user can inspect and orient the model before AI optimization.

This viewer is not meant to be a full slicer workspace. It should only include the basic tools needed to preview, position, and orient the model before generating the Orca-ready `.3mf`.

## **V1 3D Viewer Features**

The 3D viewer should support:

* Display uploaded STL/3MF model  
* Orbit camera  
* Zoom  
* Pan  
* Show a build plate/grid  
* Show model dimensions  
* Center model on plate  
* Reset model transform  
* Save current orientation/position/scale  
* Let user choose whether to keep their orientation or let AI choose orientation

## **Basic Transform Tools**

## **Move Tool**

The user should be able to move the model on the build plate.

Basic controls:

* Move X  
* Move Y  
* Move Z if needed  
* Center on plate  
* Reset position

For V1, moving on the X/Y plane is most important.

## **Rotate Tool**

The user should be able to rotate the model.

Basic controls:

* Rotate X  
* Rotate Y  
* Rotate Z  
* Rotate X 90°  
* Rotate Y 90°  
* Rotate Z 90°  
* Reset rotation

The app should save the chosen rotation and include it in the generated `.3mf`.

## **Scale Tool**

The user should be able to scale the model.

Basic controls:

* Uniform scale percentage  
* Scale X  
* Scale Y  
* Scale Z  
* Lock proportions toggle  
* Reset scale

For V1, uniform scaling is the most important. Non-uniform scaling can be included but should be treated as an advanced option.

## **Place on Face / Lay Flat Tool**

The viewer should include a tool that lets the user place the model on a selected face.

This can be called:

**Place on Face**

or

**Lay Selected Face Flat**

Workflow:

1. User clicks **Place on Face**.  
2. User selects a face or flat surface on the model.  
3. AutoSlicer rotates the model so that selected face is flat on the build plate.  
4. AutoSlicer centers the model on the plate.  
5. User can accept or undo the orientation.

If full face-selection placement is too difficult for the MVP, AutoSlicer should first support:

* Basic lay-flat  
* 90-degree rotations  
* Center on plate  
* Reset transform

Full Place on Face selection can be improved later.

## **Orientation Choice**

After the user adjusts the model, AutoSlicer should ask:

Orientation Preference:

\[Keep my orientation\]

\[Let AI choose the best orientation\]

If the user chooses **Keep my orientation**, AutoSlicer should preserve the user’s rotation, position, and scale in the generated `.3mf`.

If the user chooses **Let AI choose the best orientation**, AutoSlicer may recommend or apply a better orientation for:

* Better surface quality  
* Fewer supports  
* Stronger part direction  
* Better bed adhesion  
* Lower failure risk  
* Less material waste

If the AI changes the orientation, the report should explain why.

Example:

The model was rotated to reduce support material and improve bed contact.

## **What Not to Include in V1**

AutoSlicer V1 should not include full slicer-level tools such as:

* G-code preview  
* Full slicing preview  
* Support painting  
* Seam painting  
* Modifier meshes  
* Multi-plate management  
* Real-time slicing  
* Printer simulation  
* Full Orca-style object editing

These can be added later.

---

# **User Prompt and Print Use Case**

AutoSlicer should ask the user what the print is for.

Example prompts:

“This is a display figure. I want the cleanest surface possible and I do not care about print time.”

“This is a functional bracket. I want it strong and dimensionally accurate.”

“This is a cosplay helmet. I want smooth surfaces and minimal support damage.”

“This is a print-in-place mechanism. I need the moving parts to not fuse together.”

The user prompt is important because “maximum quality” does not mean the same thing for every print.

For a display model, quality may mean smooth surfaces, hidden seams, clean supports, and low layer visibility.

For a functional bracket, quality may mean strength, layer bonding, wall count, correct orientation, and dimensional accuracy.

For a cosplay helmet, quality may mean smooth visible surfaces, minimal support marks, low warping risk, and good bed adhesion.

For a print-in-place model, quality may mean proper clearance, no fused joints, careful first layer control, and support avoidance.

AutoSlicer should convert the user’s prompt into optimization priorities such as:

* Surface quality  
* Strength  
* Dimensional accuracy  
* Speed  
* Low waste  
* Low failure risk  
* Minimal supports  
* Support scar reduction  
* Detail preservation  
* Bed adhesion  
* Fit and tolerance accuracy

AutoSlicer should also include preset buttons for users who do not want to type a full prompt.

Example presets:

* Maximum Surface Quality  
* Functional Strength  
* Fast Draft  
* Miniature / Small Detail  
* Cosplay / Large Prop  
* Print-in-Place  
* Balanced Quality

---

# **Required Print Parameters Check**

Before generating settings, AutoSlicer should check whether it has enough important information.

AutoSlicer should not ask for information already included in the Orca profile, such as:

* Printer model  
* Nozzle size  
* Machine limits  
* Default printer speeds  
* Start and end G-code  
* Bed size  
* Basic filament profile data

However, some details change from print to print and should be confirmed.

AutoSlicer should always know:

1. **Print purpose / use case**  
   Example: display model, functional part, cosplay prop, prototype, print-in-place part.  
2. **Main priority for this print**  
   Example: max quality, strength, accuracy, speed, low waste, reliability.  
3. **Material being used**  
   Even if Orca has a filament profile, AutoSlicer should confirm the actual material because users often switch filaments.  
4. **Bed plate / build surface**  
   Example: textured PEI, smooth PEI, glass, G10, engineering plate, cool plate.  
5. **Whether supports are allowed**  
   Example: supports are fine, avoid supports, no supports on cosmetic surfaces, tree supports preferred.  
6. **Whether the AI can choose orientation**  
   The AI needs to know whether it is allowed to rotate the model for better quality, strength, support reduction, or bed adhesion.

Some questions should only be asked when relevant.

For functional parts, AutoSlicer may ask:

* Does this part need to be load-bearing?  
* Does it need to fit screws, bolts, bearings, clips, or another part?  
* Does it have tight tolerances?  
* Is strength more important than surface finish?

For display models, AutoSlicer may ask:

* Which side is most visible?  
* Are support marks acceptable?  
* Is the top surface important?  
* Will the print be painted or sanded?

For print-in-place models, AutoSlicer may ask:

* Should the moving parts move straight off the bed?  
* Are the joints fragile?  
* Should elephant foot be minimized?

AutoSlicer should not overwhelm the user with every possible question. It should only ask questions that could significantly change the settings.

---

# **Persistent Optimization Modes**

AutoSlicer should include persistent toggle modes that guide the AI across all future projects.

These should act like long-term user preferences, so the user does not need to repeat the same priorities in every prompt.

The section can be called:

**Optimization Modes**

or

**Print Priorities**

The main toggles should include:

## **Max Detail**

Prioritizes small details, smoother curves, cleaner outer walls, and fine surface quality.

## **Low Waste**

Prioritizes reducing filament usage, support waste, purge waste, and unnecessary overbuilding.

## **Max Strength**

Prioritizes mechanical strength and durability.

## **Fast Print**

Prioritizes reducing print time while keeping acceptable quality.

## **Minimal Supports**

Prioritizes reducing supports, support marks, and post-processing.

## **Best Surface Finish**

Prioritizes clean visible surfaces.

## **Dimensional Accuracy**

Prioritizes accurate fit and measurements.

## **Low Failure Risk**

Prioritizes reliability over aggressive quality.

---

# **Handling Conflicting Optimization Modes**

Some optimization modes can conflict with each other.

Examples:

* Max Detail can conflict with Fast Print.  
* Max Strength can conflict with Low Waste.  
* Minimal Supports can conflict with Low Failure Risk.  
* Low Waste can conflict with Max Strength.

AutoSlicer should detect these conflicts and either warn the user or ask which priority matters more.

Example:

“Conflict detected: You enabled both Max Strength and Low Waste. Max Strength may require more walls and infill. Low Waste tries to reduce filament use. Which should be prioritized?”

Options:

* Strength First  
* Waste First  
* Balanced

For the first version, AutoSlicer can use a simple priority system or show a warning.

---

# **Manual Overrides**

AutoSlicer should include an advanced feature called:

**Manual Overrides**

Manual Overrides replace the old locked-settings idea.

If a user wants to prevent the AI from changing a setting, they must create a Manual Override by choosing the setting and entering the exact value they want.

That value becomes locked. The AI can see the value, but it cannot change it.

AutoSlicer must optimize all other settings around the Manual Override.

Example:

Manual Override:

Ironing \= Disabled

Status: Locked

AI permission: Cannot change

Another example:

Manual Override:

Infill Density \= 25%

Status: Locked

AI permission: Cannot change

The Manual Overrides page should let users:

* Search for a slicer setting  
* Select a setting  
* Enter a manual value  
* Lock that value  
* Remove the override later  
* See which settings are currently locked  
* See warnings if their chosen value may cause problems

Manual Overrides must be validated before saving.

If a user enters a risky value, AutoSlicer should warn them.

Example:

Infill Density \= 5%

Print Type \= Load-bearing bracket

Warning:

This value may be too low for a functional part.

\[Change Value\] \[Use Anyway\]

If the value is impossible or outside hard Orca/printer limits, AutoSlicer should block it.

Example:

Layer Height \= 1.2 mm

Nozzle \= 0.4 mm

Warning:

This layer height is not valid for a 0.4 mm nozzle.

\[Change Value\]

The optimization report should include:

Manual Overrides Used:

\- Ironing: Disabled

\- Infill Density: 25%

How AutoSlicer adapted:

\- Ironing was not enabled because the user locked it to Disabled.

\- Infill density was preserved at 25%, so wall count and orientation were adjusted around that value.

---

# **Orca Setting Registry**

AutoSlicer should use a structured setting knowledge system called the **Orca Setting Registry**.

This registry should contain known OrcaSlicer settings that the AI may evaluate.

Each setting entry should include:

* Exact Orca config key  
* Display name  
* Category  
* Profile scope  
* Value type  
* Unit  
* Simple description  
* Detailed description  
* Tags  
* Safe range  
* Orca allowed range  
* Common values  
* Related settings  
* Dependencies  
* Conflict notes  
* Sensitive setting flag  
* Validation rules  
* Review priority  
* Evaluation tier  
* Conditional triggers

The most important field is the exact Orca config key. The setting name in the registry should match the way the setting is written in Orca’s config or JSON files. This allows the AI’s recommendations to map correctly to real Orca settings.

Example setting entry:

{

  "orca\_key": "sparse\_infill\_density",

  "display\_name": "Infill Density",

  "category": "Infill",

  "profile\_scope": "process",

  "value\_type": "percent",

  "unit": "%",

  "evaluation\_tier": "core",

  "tier\_reason": "Infill density affects strength, weight, print time, and material use for most prints.",

  "simple\_description": "Controls how much internal infill is printed.",

  "detailed\_description": "Higher infill can increase strength and stiffness but also increases print time and filament use. It is less important for purely cosmetic models and more important for load-bearing functional parts.",

  "tags": \[

    "strength",

    "stiffness",

    "filament\_usage",

    "print\_time",

    "weight",

    "functional\_parts"

  \],

  "safe\_range": {

    "min": 0,

    "max": 100

  },

  "orca\_allowed\_range": {

    "min": 0,

    "max": 100

  },

  "common\_values": \[5, 10, 15, 20, 25, 40, 60\],

  "depends\_on": \[

    "sparse\_infill\_pattern",

    "wall\_loops",

    "top\_shell\_layers",

    "bottom\_shell\_layers"

  \],

  "sensitive": false,

  "requires\_validation": true,

  "normal\_review\_priority": "high",

  "deep\_pass\_review\_priority": "high"

}

The complete Orca Setting Registry will be provided later. AutoSlicer should not require the full registry during early development.

For the MVP, the app should only include:

* A registry schema  
* A registry loader  
* Registry validation  
* Unknown setting detection  
* A small sample registry file with test entries

AutoSlicer should be built so the complete registry can be dropped in later.

The app should not attempt to manually create a full registry of every OrcaSlicer setting during the MVP.

---

# **Tiered Setting Evaluation System**

AutoSlicer should use a **Tiered Setting Evaluation System** to decide how much attention each setting receives during optimization.

The tier for each setting should not be hardcoded into AutoSlicer’s app logic.

Instead, each setting’s tier should be defined inside the Orca Setting Registry.

The full registry will be created later, and the registry creator will manually decide which tier each setting belongs to.

Each setting registry entry should include:

{

  "evaluation\_tier": "core | conditional | advanced",

  "tier\_reason": "Short explanation of why this setting belongs to this tier.",

  "conditional\_triggers": \[

    "bridges\_detected",

    "supports\_enabled",

    "multi\_material\_print",

    "functional\_part",

    "surface\_quality\_priority",

    "manual\_override",

    "deep\_pass"

  \]

}

## **Core Settings**

Core settings are settings that should always be actively evaluated because they usually affect most prints.

However, AutoSlicer should not decide which settings are core by itself. The registry file decides that.

A core setting may still remain unchanged.

Example:

Layer Height:

Decision: UNCHANGED\_ALREADY\_OPTIMAL

Reason: Current value already matches the user’s quality goal and nozzle setup.

## **Conditional Settings**

Conditional settings are settings that should be evaluated only when the model, material, user goal, optimization mode, Manual Override, or feedback history makes them relevant.

For example, bridge-related settings might only matter if bridges are detected.

Again, AutoSlicer should not hardcode which settings are conditional. The registry decides that.

## **Advanced Settings**

Advanced settings are usually left unchanged in Standard Optimization unless triggered by:

* Deep Pass Optimization  
* Manual Override  
* User goal  
* Detected model issue  
* Local learned preference  
* Setting dependency  
* Low AI confidence  
* Validation concern

Advanced settings should be reviewed more often in Deep Pass.

## **Important Rule**

AutoSlicer must follow the tier assigned in the setting registry.

It should not assume that a setting is core, conditional, or advanced based only on the setting name.

The registry is the source of truth.

---

# **Setting-by-Setting Optimization Logic**

The AI should consider every known Orca setting, but it should not deeply analyze every setting by default.

The standard process should be:

1. Load the selected Orca profile/config settings.  
2. Load the Orca Setting Registry.  
3. Match every Orca setting key to a registry entry.  
4. Read each setting’s `evaluation_tier`.  
5. Apply Manual Overrides first.  
6. Actively evaluate all core settings.  
7. Evaluate conditional settings when trigger conditions are met.  
8. Preserve advanced settings unless triggered.  
9. Use setting key, short description, tags, current value, model analysis, user goal, optimization modes, Manual Overrides, and local learned preferences to evaluate relevance.  
10. Open the detailed description only when a setting is relevant, risky, uncertain, manually overridden, conflicting, or likely to be changed.  
11. Generate recommended changes.  
12. Check Manual Overrides and permission rules.  
13. Check related settings and dependencies.  
14. Validate final values.  
15. Produce a final setting decision log.  
16. Generate the model-specific `.3mf`.

This system lets the AI consider all settings while still keeping the process efficient.

---

# **Decision States for Settings**

Every known setting should receive a decision state.

Possible decision states:

* UNCHANGED\_NOT\_RELEVANT  
* UNCHANGED\_ALREADY\_OPTIMAL  
* CHANGE\_RECOMMENDED  
* CHANGE\_APPLIED  
* CHANGE\_BLOCKED\_BY\_MANUAL\_OVERRIDE  
* CHANGE\_NEEDS\_USER\_CONFIRMATION  
* NEEDS\_DETAILED\_REVIEW  
* UNSUPPORTED\_UNKNOWN\_SETTING

Saving these decision states is important because they can later be used to understand what happened if the user gives negative feedback.

Example decision:

{

  "orca\_key": "outer\_wall\_speed",

  "current\_value": "120",

  "new\_value": "60",

  "decision": "CHANGE\_APPLIED",

  "reason": "The model has large visible curved exterior surfaces and the user prioritized Best Surface Finish. Lowering outer wall speed may reduce ringing and improve surface quality.",

  "confidence": 0.88,

  "used\_detailed\_description": true,

  "influenced\_by": \["Best Surface Finish", "Max Detail"\],

  "validation\_status": "passed"

}

---

# **Standard Optimization vs Deep Pass Optimization**

AutoSlicer should offer two optimization depths:

* Standard Optimization  
* Deep Pass Optimization

## **Standard Optimization**

Standard Optimization should be the default mode.

In Standard mode, the AI:

1. Checks every known Orca setting.  
2. Uses setting keys, short descriptions, tags, tiers, current values, user goals, model analysis, optimization modes, and Manual Overrides.  
3. Actively evaluates all registry-defined core settings.  
4. Evaluates conditional settings only when triggered.  
5. Usually preserves advanced settings unless triggered.  
6. Opens detailed setting descriptions only when needed.  
7. Assigns every known setting a decision state.  
8. Produces a concise but useful optimization report.

Standard mode is faster and better for most everyday prints.

Standard Optimization should not silently skip settings. Every known setting must receive a decision state.

## **Deep Pass Optimization**

Deep Pass Optimization should be an advanced-user option.

When Deep Pass is enabled, the AI performs a much more detailed setting-by-setting analysis.

Deep Pass should:

1. Check every known Orca setting.  
2. Deeply evaluate all core settings.  
3. More aggressively evaluate conditional settings.  
4. Review far more advanced settings than Standard Mode.  
5. Read detailed descriptions for far more settings.  
6. Consider how each setting interacts with related settings.  
7. Review each major setting category more deeply.  
8. Spend more time resolving tradeoffs between quality, strength, speed, waste, reliability, and user preferences.  
9. Perform a more complete dependency and conflict check.  
10. Produce a more detailed setting-by-setting decision log.  
11. Generate a more detailed optimization report.

Deep Pass should still understand that settings affect each other. It should not make isolated decisions without checking related settings.

Before running Deep Pass, AutoSlicer should warn the user:

“Deep Pass Optimization takes longer because the AI performs a much more detailed setting-by-setting review. This may take more time, use more AI processing, and cost more credits if cloud AI is enabled. Recommended for high-value prints, complex models, large prints, functional parts, final production prints, or prints where failure would waste a lot of material.”

---

# **Safety and Validation Rules**

AutoSlicer should include strong validation rules so the AI does not create bad, unsafe, or impossible settings.

AutoSlicer should:

* Never overwrite original Orca profiles.  
* Create temporary/project-specific outputs only.  
* Respect nozzle size limits.  
* Respect printer speed and acceleration limits.  
* Respect filament temperature ranges.  
* Respect the selected bed plate/build surface.  
* Use Orca allowed ranges from the setting registry when available.  
* Use safe ranges from the setting registry when available.  
* Avoid impossible layer heights.  
* Avoid support distances that fuse supports to the model.  
* Avoid unsafe temperature changes.  
* Avoid overly aggressive settings unless the user allows them.  
* Warn if a model may fail.  
* Warn if the model has thin walls, floating geometry, or poor bed contact.  
* Warn if manual support painting may be needed.  
* Respect all Manual Overrides.  
* Explain skipped recommendations caused by Manual Overrides.  
* Save all settings decisions in the project history record.

The validation system is one of the most important parts of AutoSlicer because it prevents the AI from making random or unsafe changes.

Final decisions should follow this structure:

AI Recommended

Validation Approved

Manual Overrides Checked

Final Applied

The AI should never be the final authority.

---

# **Unknown Orca Settings**

OrcaSlicer may add new settings in future updates. AutoSlicer should handle this safely.

If AutoSlicer detects a setting that does not exist in the Orca Setting Registry, it should:

* Preserve the setting unchanged.  
* Prevent the AI from modifying it.  
* Log the unknown setting key.  
* Show it in the report.  
* Allow the user to report the missing setting to the software team.

The user-facing message could say:

“New Orca setting detected: `new_wall_feature_xyz`. This setting is not yet in the AI setting registry, so it was safely left unchanged.”

AutoSlicer should include a button:

**Report Missing Setting**

For normal users, unknown setting alerts should not feel scary. AutoSlicer can simply say:

“3 unknown Orca settings were detected and safely left unchanged.”

This makes AutoSlicer more future-proof. Not every OrcaSlicer update would require AutoSlicer to immediately update, as long as unknown settings are preserved safely.

---

# **Model-Specific Orca-Ready 3MF Output**

AutoSlicer should not create permanent saved profiles by default.

Instead, every generated output should be a custom `.3mf` project for that exact model and use case.

The `.3mf` should include:

* The model  
* Plate placement  
* User-selected or AI-selected orientation  
* Model position  
* Model scale  
* Selected Orca printer/nozzle context  
* Selected filament/material context  
* Selected bed plate context  
* Model-specific process settings  
* Support settings  
* Seam settings  
* Layer height settings  
* Speed settings  
* Acceleration settings  
* Wall settings  
* Infill settings  
* Cooling settings  
* Top/bottom surface settings  
* Bed adhesion settings  
* Relevant custom modifiers if supported later

AutoSlicer should provide a button:

**Open in OrcaSlicer**

When clicked, the generated `.3mf` should open directly in OrcaSlicer.

AutoSlicer’s `.3mf` generation should be considered experimental until generated files are tested by opening them in OrcaSlicer and confirming that the model, orientation, placement, printer context, filament context, and process settings are preserved correctly.

The MVP may use known-good sample Orca `.3mf` files to understand project structure, but Orca files are only for analysis/reference and should not involve copying Orca source code.

---

# **Optimization Report**

After generating the `.3mf`, AutoSlicer should show a clear report.

The report should include:

## **User Inputs Used**

Example:

* Print purpose: Cosplay helmet  
* Main priority: Maximum surface quality  
* Material: PLA  
* Bed plate: Textured PEI  
* Supports: Avoid supports on outside surfaces  
* Orientation: AI allowed to choose best orientation  
* Time limit: No strict time limit

## **Model Transform Used**

Example:

* Position: Centered on plate  
* Rotation: User-selected  
* Scale: 100%  
* Orientation preference: Keep my orientation

## **Optimization Modes Used**

Example:

* Max Detail  
* Low Waste  
* Minimal Supports

The report should explain how these modes affected the result.

## **Manual Overrides Used**

Example:

* Ironing: Disabled  
* Infill Density: 25%

The report should explain how AutoSlicer adapted around them.

## **Optimization Depth**

Example:

* Standard Optimization  
* Deep Pass Optimization

If Deep Pass was used, the report should explain how many settings were scanned, deeply reviewed, changed, blocked, or preserved.

## **AI Usage Information**

When available, the report should show:

* AI mode used  
* Model used  
* Estimated AutoSlicer credits used  
* Estimated cost if available  
* Whether the user used managed billing or their own API key  
* Whether photo analysis was used

## **Settings Changed**

Example:

* Reduced layer height for smoother curved surfaces.  
* Lowered outer wall speed to improve surface finish.  
* Adjusted seam placement to hide the seam on less visible areas.  
* Increased top shell layers for cleaner top surfaces.  
* Adjusted support interface settings to reduce support scars.  
* Added brim because the model has limited bed contact.

## **Blocked by Manual Overrides**

Example:

* Ironing was not enabled because the user manually locked Ironing to Disabled.  
* Infill density was preserved at 25%, so wall count and orientation were adjusted around that value.

## **Unknown Settings Preserved**

Example:

* 3 unknown Orca settings were detected and safely left unchanged.

## **Warnings**

Example:

* This model has steep overhangs that may still need manual support review.  
* The front surface is highly visible, so review seam placement in Orca before printing.  
* The model is tall and narrow, so bed adhesion should be checked before printing.

## **Feedback Reminder**

Example:

“After printing, come back to the History tab and tell AutoSlicer how it turned out. Your feedback helps improve future settings.”

---

# **History Tab**

AutoSlicer should include a **History** tab that saves every generated Orca-ready `.3mf` project.

Each history item should show:

* Model name  
* Date generated  
* Printer used  
* Nozzle size  
* Material used  
* Bed plate used  
* Main print goal  
* Model analysis mode  
* Optimization modes used  
* Optimization depth used  
* Manual Overrides used  
* AI mode used  
* Model used  
* Estimated AutoSlicer credits used when available  
* Feedback status  
* Button to reopen generated `.3mf`  
* Button to view settings report  
* Button to give feedback

Users should be able to filter history by:

* Good prints  
* Bad prints  
* Awaiting feedback  
* Material  
* Printer  
* Failure type  
* Date  
* Optimization depth  
* AI mode  
* Model analysis mode

---

# **Feedback System**

After printing, the user should be able to mark the result as:

* Good  
* Bad

If the user marks the print as good, AutoSlicer should save it as a successful print.

Optional positive tags:

* Great surface quality  
* Strong part  
* Accurate fit  
* Supports removed cleanly  
* Good bed adhesion  
* Good overall result

If the user marks the print as bad, AutoSlicer should open a detailed feedback form.

The user should be able to:

* Select failure categories  
* Select detailed failure tags  
* Add severity level  
* Add when the failure happened  
* Mark likely cause  
* Upload photos  
* Choose whether uploaded photos are analyzed with AI  
* Describe what happened

Photo feedback analysis should be optional and off unless the user enables it.

---

# **Negative Feedback Failure Categories**

The feedback form should include detailed selectable failure categories.

The user should be able to select multiple categories and multiple tags.

Main categories should include:

1. Bed Adhesion / First Layer Failures  
2. Visual Appearance / Surface Quality Failures  
3. Support Failures  
4. Stringing / Oozing / Retraction Problems  
5. Over-Extrusion / Under-Extrusion Problems  
6. Dimensional Accuracy / Fit Failures  
7. Strength / Functional Failures  
8. Overhang / Bridge Failures  
9. Layer Shift / Mechanical Motion Failures  
10. Warping / Heat / Cooling Problems  
11. Filament / Material-Specific Problems  
12. Multi-Material / AMS / Color Change Failures  
13. Print-in-Place / Moving Part Failures  
14. Model Geometry / File Problems  
15. Slicer / AI Settings Logic Problems  
16. User Preference / Result Did Not Match Expectation

---

# **What Should Be Saved for Each Print**

For every generated project, AutoSlicer should save a complete history record.

Each history record should include:

* Project ID  
* Date/time generated  
* Model file name  
* Model geometry summary  
* Model analysis mode  
* Original user prompt  
* Follow-up answers  
* Selected printer  
* Selected nozzle size  
* Selected filament/material  
* Selected bed plate  
* Selected base process profile  
* 3D model transform  
* Orientation preference  
* Optimization modes used  
* Manual Overrides used  
* Optimization depth used  
* AI mode used  
* Model used  
* Estimated tokens, credits, or cost when available  
* AI-generated setting changes  
* Full setting decision log  
* Settings blocked by Manual Overrides  
* Unknown settings preserved  
* Validation warnings  
* Generated `.3mf` file path  
* Optimization report  
* User feedback status: good, bad, or pending  
* User feedback description  
* User-selected failure tags  
* Severity level  
* Failure timing  
* Likely cause selected by user  
* Uploaded feedback photos  
* Whether photo AI analysis was enabled  
* Learning type  
* Likely cause analysis  
* Confidence score  
* Global lesson candidate  
* Local user lesson

This history record is important because it allows AutoSlicer to compare negative feedback with the original prompt and AI-selected settings.

---

# **Global vs Local Learning**

The feedback system should separate print problems into two categories:

1. Logical AI optimization mistakes  
2. User-specific setup, hardware, or material problems

This distinction matters because not every failed print means the AI made a universal mistake.

## **Global AI Learning**

Global AI learning should happen when the failure appears to be caused by a bad general decision made by the AI.

Examples:

* AI placed supports on a cosmetic face even though the user said the face needed to look clean.  
* AI chose low infill for a load-bearing bracket.  
* AI prioritized Low Waste even though the user selected Max Strength.  
* AI enabled ironing even though the user manually set Ironing to Disabled.  
* AI failed to ask a required follow-up question before choosing settings.  
* AI chose an orientation that clearly weakened the part.  
* AI ignored a Manual Override.  
* AI selected support settings that were obviously wrong for the use case.  
* AI misunderstood the user’s prompt.

These should be treated as:

**Learning Type: Global AI Improvement**

If the user allows anonymous feedback sharing, this type of lesson can improve the AI across all users.

## **Local User-Specific Learning**

Local learning should happen when the issue is likely caused by the user’s specific setup rather than a universal AI mistake.

Examples:

* Poor bed adhesion because the user’s plate is dirty, worn, or not ideal for the material.  
* Stringing because the filament is wet.  
* Stringing because the user’s filament brand behaves differently.  
* Under-extrusion due to partial clogging.  
* Poor extrusion because the nozzle is worn.  
* TPU feeding issues due to tube path, AMS, or extruder limitations.  
* Warping because of room temperature or drafts.  
* First layer issues caused by bed leveling or Z-offset.  
* Ringing caused by that user’s printer acceleration, belt tension, or table stability.  
* Inconsistent surface finish due to filament brand or moisture.

These should be treated as:

**Learning Type: Local User Setup Learning**

This knowledge should be saved locally and only applied to that user’s future projects.

## **Needs Review / Uncertain**

If AutoSlicer cannot confidently tell whether the issue was caused by AI logic or the user’s setup, it should mark the issue as:

**Learning Type: Needs Review / Uncertain**

AutoSlicer can use the feedback cautiously as local context but should not apply it globally unless there is enough evidence.

---

# **Privacy and Feedback Sharing**

AutoSlicer should include privacy controls for feedback learning.

Options:

* Local Only  
* Share Anonymous AI Logic Errors  
* Share Anonymous Feedback to Improve AutoSlicer

## **Local Only**

All feedback stays on the user’s device.

## **Share Anonymous AI Logic Errors**

Only likely AI reasoning mistakes are shared for global improvement. User-specific setup issues stay local.

## **Share Anonymous Feedback to Improve AutoSlicer**

The user allows broader anonymized feedback sharing, but model files, photos, and personal data should still require separate permission.

AutoSlicer should never upload model files, photos, prompts, settings, API keys, or feedback without user permission.

---

# **API Key Security**

If advanced users bring their own API key, AutoSlicer must handle the key securely.

Rules:

* API keys must never be stored in plain text.  
* Use operating-system secure credential storage whenever possible.  
* If secure storage is not implemented in the MVP, do not save the key permanently and mark this as a known limitation.  
* API keys must never appear in logs, reports, history records, screenshots, crash dumps, analytics, or error messages.

---

# **Learned Preferences**

AutoSlicer should include a **Learned Preferences** tab.

This tab should show what AutoSlicer has learned locally from the user’s feedback.

Examples:

* You dislike ironing on PLA prints.  
* You had support scarring on cosmetic surfaces.  
* Your Silk PLA tends to string more than normal.  
* Tall thin prints on textured PEI may need stronger bed adhesion.  
* You prefer stronger walls for brackets.  
* You prefer cleaner supports over faster print time.

Each learned preference should have controls:

* Keep  
* Edit  
* Delete

This is important because users should not feel like the AI is secretly changing behavior without them knowing. AutoSlicer should make its learning visible and controllable.

---

# **UI / UX Design Direction**

The AutoSlicer UI should feel familiar to users who already use slicers like OrcaSlicer, Bambu Studio, PrusaSlicer, or Cura, but it should not look like a direct copy.

The goal is to make users immediately understand the layout while still giving AutoSlicer its own identity.

AutoSlicer is not a full slicer, so the UI should not pretend to be one. Instead, it should feel like an AI print preparation assistant that sits before OrcaSlicer.

The design should be:

* Simple  
* Clean  
* Modern  
* Beginner-friendly  
* Familiar to slicer users  
* Easy to navigate  
* Focused on generating Orca-ready `.3mf` projects

AutoSlicer should use a slicer-inspired layout:

* Top project/status bar  
* Left sidebar navigation  
* Main workspace area  
* Bottom status/warnings bar

Main sidebar tabs should include:

* Dashboard  
* Connect Orca  
* New Project  
* Optimization Modes  
* Manual Overrides  
* AI Settings  
* History  
* Learned Preferences  
* Privacy & AI Data Use  
* Settings

---

# **Dashboard**

The Dashboard should show the user’s current setup and quick actions.

Example content:

Connected to OrcaSlicer: Yes  
Default Printer: Bambu Lab P1S \- 0.4 nozzle  
Default Material: PLA  
Default Bed Plate: Textured PEI  
AI Mode: Mock / Managed Cloud / BYO API Key  
Model Analysis Mode: Full Model AI Analysis / Text Summary Only

Quick actions:

* Start New AI Project  
* View History  
* Manage Manual Overrides  
* Manage AI Settings  
* Manage Privacy Settings

---

# **New Project Screen**

The New Project screen should guide the user through the full workflow.

Sections:

1. Upload model  
2. View and orient model in 3D  
3. Select Orca setup  
4. Enter print use case  
5. Required parameter check  
6. Review optimization  
7. Generate Orca-ready `.3mf`  
8. Open in OrcaSlicer

This screen should be simple and guided. It should not overwhelm the user with every advanced slicer setting.

---

# **AI Settings Screen**

AutoSlicer should include an AI settings screen for managing AI usage.

For normal users, this screen should be simple and should show:

* Current AI mode  
* Available credits or subscription status  
* Standard Optimization models  
* Deep Pass models  
* Estimated credit usage warnings  
* Confirmation settings for expensive AI actions

For advanced users, this screen should include:

* Bring Your Own API Key mode  
* API key input  
* Provider selection  
* Model selection for Intake  
* Model selection for Strategy Pass  
* Model selection for Setting Value Pass  
* Model selection for Feedback Classification  
* Model selection for Photo Feedback Analysis  
* Monthly usage limit  
* Require confirmation before Deep Pass  
* Require confirmation before photo analysis  
* Disable cloud AI option

---

# **Color Scheme and Visual Identity**

AutoSlicer should use a modern dark-mode-first design with a technical AI feel.

Suggested colors:

* Primary background: deep navy / charcoal  
* Panel background: slightly lighter dark gray-blue  
* Primary accent: electric teal or cyan  
* Secondary accent: soft purple  
* Success: green  
* Warning: amber  
* Error: red  
* Text: off-white  
* Muted text: gray-blue

AutoSlicer should feel slicer-inspired, but it should have its own unique identity.

---

# **Unique Design Elements**

AutoSlicer should include design elements that make it feel unique.

## **AI Confidence Bar**

Shows how confident the AI is in its recommendation.

## **Print Risk Meter**

Shows how risky the print may be.

Risk levels:

* Low  
* Medium  
* High  
* Needs Review

## **Settings Impact Chips**

Small tags that explain the effects of changed settings.

Example:

Layer Height ↓ → Quality ↑, Time ↑  
Outer Wall Speed ↓ → Surface Finish ↑  
Support Density ↓ → Waste ↓, Risk ↑

## **“Why This Setting?” Dropdowns**

Every changed setting should have an expandable explanation.

## **Manual Override Badges**

If a user manually locked a value, AutoSlicer should show that clearly.

Example:

🔒 Ironing \= Disabled  
Reason: Manual Override

## **AI Learning Badges**

In History, feedback results should show whether the lesson was local or global.

## **AI Credit / Cost Badge**

AutoSlicer should show when an action may use AI credits.

Example:

Deep Pass may use more credits.  
Photo feedback analysis may use vision AI credits.

---

# **Reference Materials for Development**

The project may use screenshots of OrcaSlicer or Bambu Studio as UI inspiration. These screenshots should only be used to understand familiar slicer-style layouts.

AutoSlicer should not copy:

* Branding  
* Logos  
* Icons  
* Exact layouts  
* Exact visual assets  
* Exact colors

The goal is a familiar feel, not a clone.

The OrcaSlicer source files may also be used as a technical reference for interoperability, such as understanding profile structure, config locations, setting names, and project behavior.

However, AutoSlicer should remain a separate companion app. It should not copy OrcaSlicer source code, modify OrcaSlicer, or become an Orca fork.

---

# **Suggested Internal App Modules**

AutoSlicer should be organized into clear modules.

Suggested modules:

* Orca connection manager  
* Orca profile scanner  
* User setup manager  
* Model file loader  
* 3D model viewer  
* Transform tools manager  
* Basic geometry analyzer  
* User goal interpreter  
* Required parameter checker  
* Optimization mode manager  
* Manual Overrides manager  
* AI Provider Manager  
* Managed cloud AI provider  
* Bring-your-own-key provider  
* Mock / rule-based AI provider  
* Orca Setting Registry manager  
* Tiered evaluation manager  
* Unknown setting detector  
* Settings optimizer  
* Deep Pass optimizer  
* Dependency and conflict resolver  
* Validation engine  
* 3MF project generator  
* Orca launcher  
* Optimization report generator  
* History manager  
* Feedback manager  
* Failure tag system  
* Global vs local learning classifier  
* Local learning store  
* AI usage and credit tracker  
* Privacy settings manager  
* Local settings storage  
* Secure API key storage manager

---

# **MVP Scope**

The first version should prove the workflow before trying to perfectly optimize every possible slicer setting.

The MVP should:

1. Be a desktop app.  
2. Include required Privacy & AI Data Use agreement.  
3. Include Full Model AI Analysis and Text Summary Only options.  
4. Connect to OrcaSlicer.  
5. Detect or store Orca app path and config folder.  
6. Scan Orca profiles.  
7. Let user select printer/nozzle/filament/process/bed plate.  
8. Let user upload STL or 3MF.  
9. Include a basic 3D viewer.  
10. Include move, rotate, scale, center, reset, and basic lay-flat tools.  
11. Let user choose Keep My Orientation or Let AI Choose.  
12. Let user describe print use case.  
13. Include persistent optimization toggles.  
14. Include Manual Overrides.  
15. Include AI Provider Manager architecture.  
16. Include Mock / Rule-Based AI mode for development.  
17. Include managed cloud AI mode structure.  
18. Include bring-your-own-API-key mode structure.  
19. Include recommended model pipeline settings.  
20. Ask follow-up questions when essential print parameters are missing.  
21. Use a basic Orca Setting Registry schema and loader.  
22. Include registry-defined evaluation tiers.  
23. Scan settings using descriptions, tags, tiers, and current values.  
24. Preserve unknown settings unchanged.  
25. Generate model-specific optimized settings.  
26. Validate generated settings using registry ranges and printer/material limits.  
27. Create an Orca-ready `.3mf` project file or clearly marked experimental placeholder.  
28. Open the generated `.3mf` in OrcaSlicer.  
29. Show a report explaining what changed, why, and what was skipped or blocked.  
30. Show AI mode/model/credit usage when available.  
31. Save the project to History.  
32. Let users mark prints Good or Bad.  
33. Include negative feedback tags.  
34. Save local feedback lessons.  
35. Classify feedback as global AI issue, local setup issue, or uncertain.  
36. Include privacy controls for feedback sharing.  
37. Include optional Deep Pass Optimization for advanced users.

For the MVP, the optimizer can be rule-based first, with AI added or expanded later.

The full Orca Setting Registry should not be created during the MVP. The app should only be made capable of reading and using the registry once it is provided later.

Real AI calls should not be required for testing. Mock Mode should be used first.

---

# **Final Summary**

AutoSlicer is a separate desktop app that connects to OrcaSlicer and creates custom AI-optimized `.3mf` files for individual 3D models.

It uses the user’s existing Orca setup as the base, lets users inspect and orient their model in a basic 3D viewer, asks the user what the print is for, checks for missing required details, applies saved preferences, respects Manual Overrides, analyzes Orca settings using a structured setting registry, validates all AI recommendations, and generates a model-specific Orca-ready project file.

By default, AutoSlicer should use app-managed AI billing, where users pay for AI usage directly through AutoSlicer credits. Advanced users should be able to bring their own API keys and choose different models for Intake, Strategy Pass, Setting Value Pass, feedback classification, and photo feedback analysis.

During testing and early development, AutoSlicer should use Mock / Rule-Based Mode only so no API credits are spent.

After printing, the user can give feedback. Good feedback is saved as a success. Bad feedback is classified as either a global AI logic issue, a local user setup issue, or uncertain. Local lessons stay on the user’s device, while global lessons can improve the AI system only if the user allows anonymous sharing.

The long-term goal is to create an AI print preparation assistant that learns from real printing results and helps users get better prints without needing to manually master every slicer setting.

