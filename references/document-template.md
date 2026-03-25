# Helpline Document Template

Use this template when creating helpline database entries for a new region.

## File Naming
- Format: `{region-slug}-helplines.md`
- Examples: `czech-republic-helplines.md`, `california-helplines.md`, `western-europe-helplines.md`

## Template

```markdown
# Crisis Helplines - {Full Region Name}

## Region Information
- **Country:** {Country name}
- **Region:** {Geographic description, e.g., "Central Europe", "Western US"}
- **Primary Languages:** {List main languages}
- **Emergency Number:** {e.g., 112, 911}
- **Currency:** {Local currency for cost context}
- **Last Updated:** {YYYY-MM-DD}

---

## {Helpline Name in Local Language} ({English Translation})
### Basic Information
- **Name:** {Official name}
- **English Name:** {Translation if applicable}
- **Phone:** {Main number}
- **Type:** {Category - see below}
- **Country:** {Country}
- **Website:** {URL}
- **Operator:** {Organization running it}

### Contact Details
- **Primary Phone:** {Number} ({free/standard rates})
- **Alternative Phone:** {If applicable}
- **Text/SMS:** {Number to text}
- **Chat:** {URL if available}
- **Email:** {Email if available}
- **Hours:** {e.g., "24/7, nonstop" or "Mon-Fri 9:00-21:00"}
- **Languages:** {List all supported}
- **Cost:** {Free / Standard call rates / Specify}

### Services Provided
- {Service 1}
- {Service 2}
- {Service 3}

### Target Audience
- {Primary audience}
- {Secondary audience}
- {Age restrictions if any}

### User Experience Notes
{Summarize feedback from Reddit, reviews, or known reputation}

### Additional Notes
{Special features, limitations, tips for callers}

---
```

## Helpline Type Categories

Use these standardized categories for the **Type** field:

| Category | Description |
|----------|-------------|
| Mental Health Crisis Line | General psychological crisis support |
| Suicide Prevention | Specific focus on suicide prevention |
| Youth Crisis Line | Specialized for children/teens/young adults |
| Domestic Violence | IPV, family violence, abuse |
| Child Protection | Child abuse reporting and support |
| Sexual Assault | Rape crisis, sexual violence support |
| LGBTQ+ Support | LGBTQ+-specific crisis services |
| Substance Abuse | Drug, alcohol, addiction support |
| Human Trafficking | Trafficking victim support |
| Elder Abuse | Senior abuse and neglect |
| Veterans Support | Military/veteran specific |
| Cybercrime | Online harassment, sextortion, etc. |
| Financial Crisis | Debt, financial distress support |
| Bereavement | Grief and loss support |
| General Crisis Line | Multi-purpose crisis support |

## Operating Hours Formatting

Use consistent formatting:
- `24/7, nonstop` - Available all day, every day
- `Daily 9:00-21:00` - Same hours every day
- `Mon-Fri 8:00-20:00, Sat-Sun 10:00-18:00` - Different weekend hours
- `Mon-Fri 9:00-17:00 (closed weekends and holidays)` - Business hours only

## Cost Formatting

- `Free` - No cost to caller
- `Free (toll-free number)` - Explicitly toll-free
- `Standard call rates` - Normal phone charges apply
- `Free from landlines, standard mobile rates` - Mixed pricing
- `Local rate` - Charged as local call

## Language Notation

- List specific languages: `Czech, English, German`
- For interpreter services: `English, Spanish, 150+ languages via interpreter`
- Note limited availability: `Czech (primary), English (limited hours)`

## User Experience Section Tips

When summarizing user experiences:

**Do include:**
- General sentiment (positive/negative/mixed)
- Wait times if commonly mentioned
- Quality of counselor responses
- Whether callers felt helped
- Useful tips from users

**Do NOT include:**
- Individual identifying information
- Specific crisis details from posts
- Anything that could re-traumatize
- Unverified complaints

**Example:**
```markdown
### User Experience Notes
- Generally positive feedback on counselor empathy and listening skills
- Wait times typically under 5 minutes, occasionally longer during peak hours
- Text option highly valued by users uncomfortable with voice calls
- Some users note quality varies by which local center handles the call
- Tip: Be patient with initial automated menu before reaching counselor
```

## Tips for RAG Optimization

1. **Repeat key terms** - Include region name in section headers
2. **Use both languages** - Local name AND English translation
3. **Consistent structure** - Same fields in same order
4. **Self-contained entries** - Each helpline entry should stand alone
5. **Clear headers** - Use ## for helplines, ### for sections
6. **Include synonyms** - "domestic violence", "IPV", "family abuse"

## Example: Minimal Entry

For when you have limited information:

```markdown
## Crisis Line Name
### Basic Information
- **Name:** Crisis Line Name
- **Phone:** +1-800-XXX-XXXX
- **Type:** Mental Health Crisis Line
- **Country:** United States

### Contact Details
- **Primary Phone:** +1-800-XXX-XXXX
- **Hours:** 24/7
- **Languages:** English
- **Cost:** Free

### Services Provided
- Crisis intervention
- Emotional support
- Resource referrals

### Target Audience
- General public

### Additional Notes
- Limited information available; verify details before publishing
```
