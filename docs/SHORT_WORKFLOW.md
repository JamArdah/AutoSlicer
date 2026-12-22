# **1\. Short and Simple Workflow Documentation**

> Original design proposal. For shipped features and limitations, start with the [local workflow](LOCAL_WORKFLOW.md).

## **App Description**

**AutoSlicer** is a separate desktop companion tool for OrcaSlicer. Its purpose is to help users generate **model-specific, AI-optimized Orca-ready `.3mf` files** without manually changing hundreds of slicer settings.

AutoSlicer is not a full slicer and is not an OrcaSlicer fork. Instead, it connects to the user’s existing OrcaSlicer setup, reads their printer, nozzle, filament, process, and bed plate profiles, then creates a custom `.3mf` project for each model. The user can open that file directly in OrcaSlicer, review it, slice it, and print it.

The goal is to make 3D printing easier, smarter, and more personalized by using AI to choose better settings based on the model, the user’s goal, and past print feedback.

AutoSlicer should only generate Orca-ready `.3mf` files. It should not send prints directly to Bambu printers or any other printers. It should not bypass Bambu Connect, printer cloud systems, or restricted printer-control features.

---

## **AI Usage and Billing Summary**

AutoSlicer should include built-in AI optimization by default.

By default, users should pay for AI usage directly inside the app through AutoSlicer’s own billing or credit system. This means the user does not need to bring their own API key to use the normal version of the app.

The default user experience should be simple:

* User creates an account or uses the app’s built-in billing system.  
* User pays for AI usage through AutoSlicer.  
* AutoSlicer handles AI API calls in the background.  
* The user does not need to understand API keys, tokens, or provider setup.

However, advanced users should have the option to bring their own API key.

In **Advanced Settings**, users should be able to enter their own API keys and choose which AI models they want to use for different optimization stages.

AutoSlicer should use one shared credit balance called something like:

**AutoSlicer Credits**

Every AI action should drain from this same balance based on actual AI usage, selected model, optimization depth, model complexity, and optional photo/model analysis.

Standard Optimization should use fewer credits.  
Deep Pass should use more credits because it analyzes more settings in more detail.  
Premium Deep Pass should use the most credits because it uses stronger models and more context.

AutoSlicer should clearly warn users before running expensive AI actions, especially Deep Pass Optimization, Premium Deep Pass, and photo-based feedback analysis.

AutoSlicer should support:

* Built-in app-managed AI billing by default  
* Advanced bring-your-own-API-key mode  
* Different models for different AI stages  
* Cost/credit warnings before expensive actions  
* Mock or rule-based mode for development and testing

AutoSlicer should never require API access just to open the UI or test the basic workflow.

---

## **Testing Phase AI Rule**

During early development and testing, AutoSlicer should use **Mock / Rule-Based Mode only**.

This means:

* No real API calls  
* No real AI billing  
* No API credits used  
* No need for API keys  
* No real model dependency

The testing phase should focus on proving the workflow first:

Upload model

→ View model in 3D

→ Enter print goal

→ Ask missing questions

→ Generate mock setting decisions

→ Show report

→ Save history

→ Collect feedback

Real AI provider integration should only be added after the app works properly in Mock Mode.

Mock Mode must remain available at all times so the app can be developed and tested without spending money on API usage.

---

## **Recommended AI Model Pipeline**

AutoSlicer should use a multi-stage AI pipeline to reduce cost while keeping quality high.

The default AI pipeline should be:

Lower-Cost Intake Model

→ High-Intelligence Strategy Model

→ Lower-Cost Setting Value Model

→ Validation Engine

→ Optimization Report

→ Orca-ready 3MF

## **Stage 1: Lower-Cost Intake Model**

This is the first model the user interacts with.

Its job is to:

* Read the user’s prompt  
* Understand the basic print goal  
* Check if all required information categories are complete  
* Ask follow-up questions if anything is missing  
* Organize the user’s answers into structured fields

Recommended model for V1:

GPT-5 mini

## **Stage 2: High-Intelligence Strategy Model**

After all required information is complete, AutoSlicer sends the structured intake summary, model analysis, orientation preference, optimization modes, and Manual Overrides to a stronger model.

Its job is to decide:

* What kind of print this is  
* What matters most  
* What risks exist  
* Which setting groups matter  
* Which settings are likely to change  
* Which settings should be preserved  
* What tradeoffs should guide the optimization

Recommended model for V1 Standard Optimization:

GPT-5.4 mini

## **Stage 3: Lower-Cost Setting Value Model**

After the strategy is created, AutoSlicer switches back to a lower-cost model.

Its job is to:

* Follow the strategy plan  
* Review selected settings  
* Propose specific setting values  
* Explain each recommendation  
* Respect Manual Overrides  
* Use the Orca Setting Registry

Recommended model for V1:

GPT-5 mini

## **Stage 4: Validation Engine**

The validation engine is not AI. It is AutoSlicer’s code.

It checks:

* Orca allowed ranges  
* Safe ranges  
* Printer limits  
* Filament limits  
* Nozzle size  
* Bed plate  
* Manual Overrides  
* Unknown settings  
* Setting dependencies

The AI recommends.  
Validation approves.  
AutoSlicer applies.

---

## **Model Use by Optimization Type**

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

## **Privacy & AI Data Use Summary**

AutoSlicer should include a **Privacy & AI Data Use Policy** that users must review and agree to during first-time setup.

This policy should also be available later under:

**Settings → Privacy & AI Data Use**

AutoSlicer should clearly explain what data may be sent to AI systems and what stays local.

AutoSlicer should support two model analysis modes:

## **Full Model AI Analysis — Best Results**

This should be the recommended mode for best optimization quality.

In this mode, AutoSlicer may send the uploaded 3D model file, rendered model screenshots, or deeper model analysis data to the AI system so it can make better setting recommendations.

This can help the AI better understand:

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

## **Text Summary Only — More Private**

This mode is for users who do not want the full model file sent to an AI system.

In this mode, AutoSlicer keeps the full 3D model file local. AutoSlicer analyzes the model locally and sends only a text-based summary to the AI.

Example:

Model Summary:

\- Height: 180 mm

\- Bed contact area: small

\- Overhang risk: high

\- Bridge risk: medium

\- Thin wall risk: low

\- Large visible curved surfaces: yes

\- Detail level: high

This mode may be less accurate than Full Model AI Analysis, but it gives users more privacy.

Photo feedback analysis should be optional. AutoSlicer should not analyze uploaded feedback photos with AI unless the user explicitly allows it.

---

## **Simple Workflow**

### **Step 1: Privacy and Setup Agreement**

When the user first opens AutoSlicer, they should review and agree to the **Privacy & AI Data Use Policy**.

The user should choose a model analysis mode:

* **Full Model AI Analysis — Best Results**  
* **Text Summary Only — More Private**

The user should also be able to change this later in Settings.

AutoSlicer should not run cloud AI optimization until the user agrees to the privacy and AI data use terms.

---

### **Step 2: Connect to OrcaSlicer**

The user opens AutoSlicer and clicks **Connect to OrcaSlicer**.

AutoSlicer detects or asks for:

* OrcaSlicer application path  
* OrcaSlicer configuration folder  
* Printer profiles  
* Nozzle profiles  
* Filament profiles  
* Process profiles  
* Bed plate options

AutoSlicer only reads the Orca setup. It does not overwrite or permanently change the user’s original Orca profiles.

OrcaSlicer source files, profiles, and sample `.3mf` files should only be used as read-only references to understand setting structures, profile formats, and `.3mf` project structure. AutoSlicer should not copy OrcaSlicer source code, modify OrcaSlicer, or build inside the OrcaSlicer repository.

---

### **Step 3: Start a New Project**

The user clicks **New Project** and uploads a model file.

Supported file types for the first version:

* `.stl`  
* `.3mf`

AutoSlicer analyzes the model and checks basic things like:

* Model size  
* Estimated volume  
* Bed contact area  
* Thin/tall shape risks  
* Overhangs  
* Bridges  
* Thin walls  
* Small details  
* Possible failure risks

---

### **Step 4: View and Orient the Model in 3D**

After upload, the model should appear in a basic 3D build-plate viewer.

The V1 3D viewer should include:

* Orbit camera  
* Zoom  
* Pan  
* Build plate/grid display  
* Model dimensions  
* Move tool  
* Rotate tool  
* Scale tool  
* Center on plate  
* Reset transform  
* Place on Face / Lay Selected Face Flat  
* Save current transform

The user should be able to move, rotate, scale, and place the model on a selected face before optimization.

AutoSlicer should then ask:

Orientation Preference:

\[Keep my orientation\]

\[Let AI choose the best orientation\]

If the user chooses **Keep my orientation**, AutoSlicer should preserve the user’s selected position, rotation, and scale.

If the user chooses **Let AI choose the best orientation**, AutoSlicer may recommend or apply a better orientation for:

* Better surface quality  
* Fewer supports  
* Stronger part direction  
* Better bed adhesion  
* Lower failure risk  
* Less material waste

For V1, AutoSlicer should not include full slicer-level tools like slicing preview, G-code preview, support painting, seam painting, modifier meshes, multi-plate workflows, printer simulation, or live support generation.

If full Place on Face selection is too difficult for the MVP, AutoSlicer should first support basic lay-flat, 90-degree rotation, center-on-plate, and reset tools.

---

### **Step 5: Choose the Base Orca Setup**

The user selects the Orca setup they want to use.

This includes:

* Printer  
* Nozzle size  
* Filament/material  
* Process profile  
* Bed plate/build surface

AutoSlicer uses this as the base and applies AI-generated changes only for the current model.

---

### **Step 6: Tell the AI What the Print Is For**

The user explains the purpose of the print.

Examples:

* “This is a display figure. I want maximum surface quality.”  
* “This is a functional bracket. I want it strong and accurate.”  
* “This is a cosplay helmet. I want smooth surfaces and minimal support damage.”  
* “This is a print-in-place mechanism. I need the parts to move freely.”

The user can also choose quick presets like:

* Max Surface Quality  
* Functional Strength  
* Fast Draft  
* Miniature / Small Detail  
* Cosplay / Large Prop  
* Print-in-Place  
* Balanced Quality

---

### **Step 7: AI Checks for Missing Required Information**

Before changing settings, AutoSlicer checks whether it has enough information.

AutoSlicer should always know:

* Print purpose  
* Main priority  
* Material  
* Bed plate  
* Whether supports are allowed  
* Whether AI can choose orientation

If something important is missing, AutoSlicer asks follow-up questions.

Example:

“Before I generate the Orca-ready 3MF, I need a few details: What material are you using? Are supports okay? Can I choose the best orientation?”

AutoSlicer should only ask questions that matter for the print.

---

### **Step 8: Apply User Preferences**

AutoSlicer applies the user’s saved preferences.

These include **Optimization Modes**, such as:

* Max Detail  
* Low Waste  
* Max Strength  
* Fast Print  
* Minimal Supports  
* Best Surface Finish  
* Dimensional Accuracy  
* Low Failure Risk

AutoSlicer should also apply **Manual Overrides**.

Manual Overrides replace the old locked-settings idea.

If the user wants to prevent the AI from changing a setting, they must create a Manual Override by choosing the setting and entering the exact value they want.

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

The AI can see Manual Override values, but it cannot change them. AutoSlicer must optimize all other settings around the user’s chosen values.

Manual Overrides should be validated before saving. If the user enters a risky value, AutoSlicer should warn them. If the value is impossible or outside Orca/printer limits, AutoSlicer should block it.

---

### **Step 9: AI Reviews the Slicer Settings**

AutoSlicer uses a setting knowledge system called the **Orca Setting Registry**.

Each registry entry may include:

* Exact Orca setting key  
* Simple description  
* Detailed description  
* Tags  
* Category  
* Safe ranges  
* Orca allowed ranges  
* Dependencies  
* Related settings  
* Validation rules  
* Evaluation tier

The full Orca Setting Registry will be provided later. AutoSlicer should be built to read and use those registry files, but it should not require the full registry to exist during early development.

AutoSlicer should not manually create the complete registry of every Orca setting during the MVP.

---

### **Step 10: Tiered Setting Evaluation**

AutoSlicer should use a **Tiered Setting Evaluation System**.

The tier for each setting should not be hardcoded into AutoSlicer’s app logic. The tier should come from the Orca Setting Registry.

Possible tiers:

core

conditional

advanced

The registry creator will manually decide later which settings belong in each tier.

AutoSlicer should read each setting’s `evaluation_tier` field and use it during optimization.

In Standard Optimization:

* Core settings are always actively evaluated.  
* Conditional settings are evaluated when their trigger conditions are met.  
* Advanced settings are usually preserved unless triggered.  
* Every known setting still receives a decision state.  
* Unknown settings are preserved unchanged.

In Deep Pass Optimization:

* Core settings are deeply evaluated.  
* Conditional settings are more aggressively evaluated.  
* Advanced settings receive much more attention than in Standard Mode.  
* More detailed descriptions are loaded.  
* More dependency checks are performed.

Manual Overrides override the tier system. If the user manually sets a value for any setting, AutoSlicer must evaluate that setting regardless of whether it is core, conditional, or advanced.

---

### **Step 11: Standard Optimization vs Deep Pass**

AutoSlicer should have two optimization depths:

## **Standard Optimization**

Standard Optimization should:

* Check every known setting  
* Use short descriptions, tags, tiers, and current values first  
* Deeply review only important, relevant, risky, uncertain, or conflicting settings  
* Assign every known setting a decision state  
* Save time and AI credits  
* Be the default for most users

Standard Optimization should not silently skip settings. Every known setting must receive a decision state.

Example decision states:

UNCHANGED\_NOT\_RELEVANT

UNCHANGED\_ALREADY\_OPTIMAL

CHANGE\_RECOMMENDED

CHANGE\_APPLIED

CHANGE\_BLOCKED\_BY\_MANUAL\_OVERRIDE

CHANGE\_NEEDS\_USER\_CONFIRMATION

NEEDS\_DETAILED\_REVIEW

UNSUPPORTED\_UNKNOWN\_SETTING

## **Deep Pass Optimization**

Advanced users can enable **Deep Pass Optimization**.

Deep Pass makes the AI spend more time reviewing settings in detail. It is slower, but it may give better results for complex or high-value prints.

AutoSlicer should warn the user before running Deep Pass because it may:

* Take longer  
* Use more AI processing  
* Cost more credits if cloud AI is used  
* Generate a longer report

Deep Pass is best for:

* Large prints  
* Complex models  
* Functional parts  
* Final production prints  
* Expensive filament  
* Prints where failure would waste a lot of time or material

---

### **Step 12: Validate AI Recommendations**

The AI should not be the final authority.

The AI can recommend setting changes, but AutoSlicer’s validation engine decides what is safe and allowed.

Validation should check:

* Orca allowed ranges from the registry  
* Safe ranges from the registry  
* Printer limits  
* Filament limits  
* Nozzle size  
* Bed plate  
* Manual Overrides  
* Required user inputs  
* Setting dependencies  
* Unknown setting preservation

Final decisions should follow this structure:

AI Recommended

Validation Approved

Manual Overrides Checked

Final Applied

---

### **Step 13: Generate the Orca-Ready 3MF**

After analysis and validation, AutoSlicer generates a custom `.3mf` project for that exact model.

The `.3mf` should include:

* The model  
* Plate placement  
* User-selected or AI-selected orientation  
* Position  
* Scale  
* Printer/nozzle context  
* Filament/material context  
* Bed plate context  
* Process settings  
* Support settings  
* Seam settings  
* Layer height settings  
* Speed settings  
* Cooling settings  
* Wall/infill settings  
* Bed adhesion settings

The user then clicks:

**Open in OrcaSlicer**

The file opens directly in OrcaSlicer for review, slicing, and printing.

AutoSlicer’s `.3mf` generation should be considered experimental until generated files are tested by opening them in OrcaSlicer and confirming that the model, orientation, placement, printer context, filament context, and process settings are preserved correctly.

The MVP may use known-good sample Orca `.3mf` files to understand project structure, but Orca files are only for analysis/reference and should not involve copying Orca source code.

---

### **Step 14: Show the Optimization Report**

After generating the file, AutoSlicer shows a clear report.

The report should include:

* User inputs used  
* Optimization modes used  
* Manual Overrides used  
* Settings changed  
* Why each setting changed  
* Settings blocked by Manual Overrides  
* Unknown settings preserved  
* Warnings  
* AI confidence score  
* Print risk level  
* AI usage mode  
* Model used  
* Estimated credits or cost, when available  
* Deep Pass summary, if used

Example:

“Layer height was reduced for smoother curved surfaces.”  
“Outer wall speed was lowered to improve surface finish.”  
“Ironing was not enabled because the user locked Ironing to Disabled.”  
“Infill density was preserved at 25%, so wall count and orientation were adjusted around that value.”

---

### **Step 15: Save to History**

Every generated project is saved in the **History** tab.

Each history item should include:

* Model name  
* Date generated  
* Printer  
* Nozzle  
* Material  
* Bed plate  
* Original user prompt  
* Model analysis mode  
* AI-selected settings  
* Optimization modes  
* Manual Overrides  
* 3D model transform  
* Orientation preference  
* AI mode used  
* Model used  
* Estimated credits or cost, when available  
* Generated `.3mf`  
* Report  
* Feedback status

The user can reopen the `.3mf`, view the report, or give feedback after printing.

---

### **Step 16: User Gives Print Feedback**

After printing, the user can mark the print as:

* Good  
* Bad

If the print was good, AutoSlicer saves it as a successful reference.

If the print was bad, the user can select failure categories, add details, and upload photos.

Failure categories include:

* Bed adhesion / first layer  
* Visual appearance / surface quality  
* Supports  
* Stringing / retraction  
* Over-extrusion / under-extrusion  
* Dimensional accuracy / fit  
* Strength / function  
* Overhangs / bridges  
* Layer shift / mechanical motion  
* Warping / cooling  
* Filament / material  
* Multi-material / AMS  
* Print-in-place moving parts  
* Model geometry issues  
* AI settings logic issues  
* Result did not match preference

The user can also select severity, failure timing, likely cause, and write a description.

Photo feedback analysis should be optional. The user should be able to save photos locally without sending them to AI.

---

### **Step 17: AI Learns From Feedback**

AutoSlicer separates feedback into two types:

## **Global AI Learning**

Used when the AI made a logical mistake.

Examples:

* AI ignored the user’s main priority.  
* AI chose weak settings for a strong part.  
* AI placed supports on a cosmetic face.  
* AI failed to ask an important question.  
* AI ignored a Manual Override.

These lessons can improve the AI across all users only if the user allows anonymous sharing.

## **Local User Learning**

Used when the issue is specific to the user’s setup.

Examples:

* Filament was wet.  
* Bed plate had poor adhesion.  
* User’s Silk PLA strings a lot.  
* Printer has ringing at certain speeds.  
* TPU has feeding issues on that setup.  
* User dislikes ironing results.

These lessons stay local and only affect that user’s future recommendations.

---

### **Step 18: Learned Preferences**

AutoSlicer should have a **Learned Preferences** tab showing what it has learned from the user’s prints.

Example:

* You dislike ironing on PLA prints.  
* Your Silk PLA tends to string.  
* Tall thin prints on textured PEI need stronger bed adhesion.  
* You prefer cleaner supports over faster print time.

The user can keep, edit, or delete each learned preference.

---

## **Simple Summary**

AutoSlicer connects to OrcaSlicer, uses the user’s existing printer and filament setup, analyzes a 3D model, lets the user inspect and orient the model in a basic 3D viewer, asks the necessary questions, applies user preferences and Manual Overrides, generates a custom Orca-ready `.3mf`, and learns from print feedback.

The main goal is to make advanced slicer optimization easier by giving users an AI assistant that understands both the model and the user’s real printing results.

