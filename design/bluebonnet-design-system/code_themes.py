"""Syntax themes built from the code-* tokens in tokens.json. Called by build.py.

One mapping, four outputs:
  dist/<version>/bluebonnet-code.css         src/code.css + highlight.js scopes as var(--code-*), follows data-theme
  themes/highlightjs/bluebonnet-{light,dark}.css   hex copies in highlight.js's own format, ready for src/styles/
  themes/intellij/Bluebonnet {Light,Dark}.icls     editor color schemes (Settings > Editor > Color Scheme > Import)
  themes/intellij/bluebonnet-intellij.jar          plugin: both schemes plus Islands-based UI themes (Install Plugin from Disk)

Roles are token names, so every color here is a Bluebonnet token, resolved per theme.
"""
import io
import json
import plistlib
import re
import zipfile

PAGE = "https://danwatt.github.io/ai-experiments/design/bluebonnet-design-system/syntax.html"

K, S, N, C, F, T = "code-keyword", "code-string", "code-number", "code-comment", "code-function", "code-type"
INK, MUTED = "ink", "ink-muted"

# ---------- highlight.js ----------
# (selectors, role, extra declarations). Scope list: highlight.js docs/css-classes-reference.rst.
# Variables, parameters, properties, operators and punctuation stay ink, as on danwatt.org.
HLJS = [
    ([".hljs-keyword", ".hljs-meta .hljs-keyword", ".hljs-template-tag", ".hljs-section", ".hljs-selector-pseudo"], K, ["font-weight: 600"]),
    ([".hljs-string", ".hljs-regexp", ".hljs-meta .hljs-string", ".hljs-selector-attr", ".hljs-code"], S, []),
    ([".hljs-number", ".hljs-literal", ".hljs-symbol", ".hljs-variable.constant_", ".hljs-bullet", ".hljs-char.escape_", ".hljs-formula"], N, []),
    ([".hljs-comment", ".hljs-quote", ".hljs-meta.shebang_"], C, ["font-style: italic"]),
    ([".hljs-title", ".hljs-title.function_", ".hljs-title.function_.invoke__", ".hljs-attr", ".hljs-attribute",
      ".hljs-template-variable", ".hljs-selector-class", ".hljs-selector-id"], F, []),
    ([".hljs-type", ".hljs-built_in", ".hljs-title.class_", ".hljs-title.class_.inherited__", ".hljs-class .hljs-title",
      ".hljs-name", ".hljs-selector-tag", ".hljs-meta"], T, []),
    ([".hljs-subst", ".hljs-variable", ".hljs-variable.language_", ".hljs-params", ".hljs-property",
      ".hljs-operator", ".hljs-punctuation", ".hljs-tag"], INK, []),
    ([".hljs-meta.prompt_"], MUTED, ["user-select: none"]),
]
HLJS_TAIL = [
    # a doc tag keeps the comment's color and italic, set in semibold
    ([".hljs-doctag"], None, ["font-weight: 600"]),
    ([".hljs-addition"], "success", ["background-color: {success-soft}"]),
    ([".hljs-deletion"], "danger", ["background-color: {danger-soft}"]),
    ([".hljs-emphasis"], None, ["font-style: italic"]),
    ([".hljs-strong"], None, ["font-weight: 700"]),
    ([".hljs-link"], "bluebonnet", ["text-decoration: underline"]),
]


def hljs_rules(color):
    """color(token) -> CSS value. Returns the rule block for every scope."""
    out = []
    for sels, role, extra in HLJS + HLJS_TAIL:
        decls = ([f"color: {color(role)}"] if role else []) + [e.format_map(_Fmt(color)) for e in extra]
        out.append(",\n".join(sels) + " {\n" + "".join(f"  {d};\n" for d in decls) + "}")
    return "\n\n".join(out) + "\n"


class _Fmt(dict):
    def __init__(self, color):
        self.color = color

    def __missing__(self, key):
        return self.color(key)


def hljs_file(theme, color, title, palette=None):
    if palette:
        desc = (f"{theme.capitalize()} theme in the {palette} palette of the Bluebonnet design system. "
                "Every color is at least 4.5:1 on the background.")
    else:
        desc = (
            f"{theme.capitalize()} theme from the Bluebonnet design system: bluebonnet blue keywords, live oak strings, winecup numbers, "
            "agave functions and verbena types. Every color is at least 4.5:1 on the background."
        )
    head = (
        "/*!\n"
        f"  Theme: {title}\n"
        f"  Description: {desc}\n"
        "  Author: Dan Watt (https://github.com/danwatt)\n"
        "  Maintainer: @danwatt\n"
        f"  Website: {PAGE}\n"
        "*/\n\n"
    )
    root = f".hljs {{\n  color: {color(INK)};\n  background: {color('surface-sunken')};\n}}\n\n"
    return head + root + hljs_rules(color)


# ---------- IntelliJ ----------
# Editor and caret-row grounds per theme. Light editors sit on white with surface-sunken around them;
# dark editors on surface with the darker surface-sunken around them (Islands' frame).
GROUND = {
    "light": {"editor": "surface-raised", "caret": "surface", "inlay": "surface-sunken", "frame": "surface-sunken", "hover": "surface-sunken", "pressed": "line"},
    "dark": {"editor": "surface", "caret": "surface-raised", "inlay": "line", "frame": "surface-sunken", "hover": "surface-raised", "pressed": "line"},
}

# key: (foreground, background, font type 0 plain 1 bold 2 italic 3 both, effect color, effect type, error stripe)
# effect types: 0 box, 1 underline, 2 wave, 3 strikeout
def A(fg=None, bg=None, font=0, effect=None, etype=None, stripe=None):
    return {"fg": fg, "bg": bg, "font": font, "effect": effect, "etype": etype, "stripe": stripe}


IJ_SYNTAX = {
    # language defaults: most languages inherit these
    "DEFAULT_KEYWORD": A(K, font=1),
    "DEFAULT_STRING": A(S),
    "DEFAULT_VALID_STRING_ESCAPE": A(N, font=1),
    "DEFAULT_INVALID_STRING_ESCAPE": A(S, effect="danger", etype=2),
    "DEFAULT_NUMBER": A(N),
    "DEFAULT_CONSTANT": A(N),
    "DEFAULT_PREDEFINED_SYMBOL": A(T),
    "DEFAULT_LABEL": A(N),
    "DEFAULT_LINE_COMMENT": A(C, font=2),
    "DEFAULT_BLOCK_COMMENT": A(C, font=2),
    "DEFAULT_DOC_COMMENT": A(C, font=2),
    "DEFAULT_DOC_COMMENT_TAG": A(C, font=3),
    "DEFAULT_DOC_COMMENT_TAG_VALUE": A(C, font=2),
    "DEFAULT_DOC_MARKUP": A(C, font=2),
    "DEFAULT_FUNCTION_DECLARATION": A(F),
    "DEFAULT_FUNCTION_CALL": A(F),
    "DEFAULT_INSTANCE_METHOD": A(F),
    "DEFAULT_STATIC_METHOD": A(F, font=2),
    "DEFAULT_CLASS_NAME": A(T),
    "DEFAULT_CLASS_REFERENCE": A(T),
    "DEFAULT_INTERFACE_NAME": A(T),
    "DEFAULT_METADATA": A(T),
    "DEFAULT_TAG": A(T),
    "DEFAULT_ATTRIBUTE": A(F),
    "DEFAULT_ENTITY": A(N),
    "DEFAULT_IDENTIFIER": A(INK),
    "DEFAULT_LOCAL_VARIABLE": A(INK),
    "DEFAULT_REASSIGNED_LOCAL_VARIABLE": A(INK),
    "DEFAULT_PARAMETER": A(INK),
    "DEFAULT_REASSIGNED_PARAMETER": A(INK),
    "DEFAULT_GLOBAL_VARIABLE": A(INK, font=2),
    "DEFAULT_INSTANCE_FIELD": A(INK),
    "DEFAULT_STATIC_FIELD": A(INK, font=2),
    "DEFAULT_OPERATION_SIGN": A(INK),
    "DEFAULT_BRACES": A(INK),
    "DEFAULT_BRACKETS": A(INK),
    "DEFAULT_PARENTHS": A(INK),
    "DEFAULT_COMMA": A(INK),
    "DEFAULT_DOT": A(INK),
    "DEFAULT_SEMICOLON": A(INK),
    "DEFAULT_TEMPLATE_LANGUAGE_COLOR": A(INK),
    # Java and Kotlin keys the parent schemes color on their own
    "INSTANCE_FIELD_ATTRIBUTES": A(INK),
    "STATIC_FIELD_ATTRIBUTES": A(INK, font=2),
    "STATIC_FINAL_FIELD_ATTRIBUTES": A(N, font=2),
    "ENUM_CONST": A(N),
    "TYPE_PARAMETER_NAME_ATTRIBUTES": A(T),
    "ANNOTATION_NAME_ATTRIBUTES": A(T),
    "ANNOTATION_ATTRIBUTE_NAME_ATTRIBUTES": A(F),
    "IMPLICIT_ANONYMOUS_CLASS_PARAMETER_ATTRIBUTES": A(INK),
    "KOTLIN_LABEL": A(N),
    "KOTLIN_NAMED_ARGUMENT": A(INK),
    "KOTLIN_ENUM_ENTRY": A(N),
    "KOTLIN_EXTENSION_FUNCTION_CALL": A(F, font=2),
    "KOTLIN_PACKAGE_FUNCTION_CALL": A(F),
    # Python
    "PY.DECORATOR": A(T),
    "PY.BUILTIN_NAME": A(T),
    "PY.SELF_PARAMETER": A(INK, font=2),
    "PY.KEYWORD_ARGUMENT": A(INK),
    "PY.FUNC_DEFINITION": A(F),
    "PY.CLASS_DEFINITION": A(T),
    "PY.PREDEFINED_DEFINITION": A(F),
    "PY.PREDEFINED_USAGE": A(T),
    # Go
    "GO_BUILTIN_CONSTANT": A(N), "GO_LOCAL_CONSTANT": A(N), "GO_PACKAGE_EXPORTED_CONSTANT": A(N), "GO_PACKAGE_LOCAL_CONSTANT": A(N),
    "GO_BUILTIN_FUNCTION_CALL": A(F), "GO_EXPORTED_FUNCTION": A(F), "GO_EXPORTED_FUNCTION_CALL": A(F),
    "GO_LOCAL_FUNCTION": A(F), "GO_LOCAL_FUNCTION_CALL": A(F),
    "GO_BUILTIN_TYPE_REFERENCE": A(T), "GO_TYPE_REFERENCE": A(T),
    "GO_BUILTIN_VARIABLE": A(INK), "GO_METHOD_RECEIVER": A(INK), "GO_PACKAGE": A(INK), "GO_SHADOWING_VARIABLE": A(INK),
    "GO_COMMENT_REFERENCE": A(C, font=3),
    # JavaScript and TypeScript
    "JS.REGEXP": A(S),
    "JS.LOCAL_VARIABLE": A(INK),
    "JS.GLOBAL_VARIABLE": A(INK, font=2),
    "JS.INSTANCE_MEMBER_FUNCTION": A(F),
    "JS.JSX_CLIENT_COMPONENT": A(T),
    # HTML and XML: brackets in ink, names in type, attributes in function
    "XML_TAG": A(INK), "HTML_TAG": A(INK),
    "XML_TAG_NAME": A(T), "HTML_TAG_NAME": A(T), "XML_CUSTOM_TAG_NAME": A(T), "HTML_CUSTOM_TAG_NAME": A(T),
    "XML_ATTRIBUTE_NAME": A(F), "HTML_ATTRIBUTE_NAME": A(F),
    "XML_ATTRIBUTE_VALUE": A(S), "HTML_ATTRIBUTE_VALUE": A(S),
    "XML_ENTITY_REFERENCE": A(N), "HTML_ENTITY_REFERENCE": A(N),
    "XML_PROLOGUE": A(MUTED),
    # CSS, Sass, Less
    "CSS.PROPERTY_NAME": A(F), "CSS.TAG_NAME": A(T), "CSS.CLASS_NAME": A(F), "CSS.IDENT": A(INK),
    "CSS.COLOR": A(N), "CSS.NUMBER": A(N), "CSS.IMPORTANT": A(K, font=1), "CSS.URL": A(S), "CSS.FUNCTION": A(F),
    "SASS_VARIABLE": A(INK), "SASS_MIXIN": A(F), "SASS_DIRECTIVE": A(K, font=1), "SASS_RULE": A(T),
    "SASS_ATTRIBUTE": A(F), "SASS_CONSTANT": A(N), "SASS_COMMENT": A(C, font=2), "LESS_VARIABLE": A(INK),
    # data formats
    "JSON.PROPERTY_KEY": A(F), "JSON.KEYWORD": A(N),
    "YAML_SCALAR_KEY": A(F), "YAML_ANCHOR": A(N),
    "PROPERTIES.KEY": A(F), "PROPERTIES.KEY_VALUE_SEPARATOR": A(INK), "PROPERTIES.INVALID_STRING_ESCAPE": A(S, effect="danger", etype=2),
    # Markdown
    **{f"MARKDOWN_HEADER_LEVEL_{i}": A(K, font=1) for i in range(1, 7)},
    "MARKDOWN_CODE_SPAN": A(S), "MARKDOWN_CODE_BLOCK": A(S), "MARKDOWN_CODE_FENCE": A(MUTED),
    "MARKDOWN_LINK_TEXT": A("bluebonnet"), "MARKDOWN_AUTO_LINK": A("bluebonnet", effect="bluebonnet", etype=1),
    "MARKDOWN_BLOCK_QUOTE_MARKER": A(C),
    # regular expressions
    "REGEXP.META": A(K), "REGEXP.ESC_CHARACTER": A(N), "REGEXP.CHAR_CLASS": A(T), "REGEXP.QUOTE_CHARACTER": A(N),
    "REGEXP.BRACES": A(INK), "REGEXP.BRACKETS": A(INK), "REGEXP.PARENTHS": A(INK), "REGEXP.REDUNDANT_ESCAPE": A(MUTED),
    # XPath, Gherkin, file types you define yourself
    "XPATH.KEYWORD": A(K, font=1), "XPATH.FUNCTION": A(F), "XPATH.XPATH_NAME": A(T), "XPATH.XPATH_VARIABLE": A(INK),
    "GHERKIN_PYSTRING": A(S), "GHERKIN_REGEXP_PARAMETER": A(N),
    **{f"CUSTOM_KEYWORD{i}_ATTRIBUTES": A(K, font=1) for i in range(1, 5)},
    "CUSTOM_STRING_ATTRIBUTES": A(S), "CUSTOM_NUMBER_ATTRIBUTES": A(N),
    "CUSTOM_LINE_COMMENT_ATTRIBUTES": A(C, font=2), "CUSTOM_MULTI_LINE_COMMENT_ATTRIBUTES": A(C, font=2),
    "CUSTOM_VALID_STRING_ESCAPE_ATTRIBUTES": A(N), "CUSTOM_INVALID_STRING_ESCAPE_ATTRIBUTES": A(S, effect="danger", etype=2),
    "TEMPLATE_VARIABLE_ATTRIBUTES": A(F),
    # rainbow brackets and identifiers: the five code colors, all text-safe
    "RAINBOW_COLOR0": A(K), "RAINBOW_COLOR1": A(F), "RAINBOW_COLOR2": A(N), "RAINBOW_COLOR3": A(S), "RAINBOW_COLOR4": A(T),
}


def ij_editor(g):
    """Editor feedback attributes; g is the GROUND entry for the theme."""
    return {
        "TEXT": A(INK, g["editor"]),
        "IDENTIFIER_UNDER_CARET_ATTRIBUTES": A(bg="chart-band", stripe="bluebonnet"),
        "WRITE_IDENTIFIER_UNDER_CARET_ATTRIBUTES": A(bg="paintbrush-soft", stripe="paintbrush"),
        "SEARCH_RESULT_ATTRIBUTES": A(bg="warning-soft", stripe="firewheel"),
        "TEXT_SEARCH_RESULT_ATTRIBUTES": A(bg="warning-soft", stripe="firewheel"),
        "WRITE_SEARCH_RESULT_ATTRIBUTES": A(bg="paintbrush-soft", stripe="paintbrush"),
        "MATCHED_BRACE_ATTRIBUTES": A(bg="bluebonnet-soft", font=1),
        "UNMATCHED_BRACE_ATTRIBUTES": A(bg="danger-soft"),
        "ERRORS_ATTRIBUTES": A(effect="danger", etype=2, stripe="danger"),
        "WRONG_REFERENCES_ATTRIBUTES": A("danger"),
        "WARNING_ATTRIBUTES": A(effect="firewheel", etype=2, stripe="firewheel"),
        "GENERIC_SERVER_ERROR_OR_WARNING": A(effect="firewheel", etype=2, stripe="firewheel"),
        "INFO_ATTRIBUTES": A(effect="line-strong", etype=2),
        "DEPRECATED_ATTRIBUTES": A(effect=INK, etype=3),
        "MARKED_FOR_REMOVAL_ATTRIBUTES": A(effect="danger", etype=3),
        "NOT_USED_ELEMENT_ATTRIBUTES": A(C),
        "TODO_DEFAULT_ATTRIBUTES": A("paintbrush", font=3, stripe="paintbrush"),
        "HYPERLINK_ATTRIBUTES": A("bluebonnet", effect="bluebonnet", etype=1),
        "FOLLOWED_HYPERLINK_ATTRIBUTES": A("winecup", effect="winecup", etype=1),
        "CTRL_CLICKABLE": A("bluebonnet", effect="bluebonnet", etype=1),
        "BAD_CHARACTER": A(bg="danger-soft"),
        "FOLDED_TEXT_ATTRIBUTES": A(MUTED, g["inlay"]),
        "LIVE_TEMPLATE_ATTRIBUTES": A(effect="bluebonnet", etype=0),
        "BREAKPOINT_ATTRIBUTES": A(bg="danger-soft"),
        "EXECUTIONPOINT_ATTRIBUTES": A(bg="bluebonnet-soft"),
        "DEBUGGER_INLINED_VALUES": A(C, font=2),
        "DEBUGGER_INLINED_VALUES_EXECUTION_LINE": A(C, font=2),
        "DEBUGGER_INLINED_VALUES_MODIFIED": A("paintbrush", font=2),
        "INLAY_DEFAULT": A(MUTED, g["inlay"]),
        "INLINE_PARAMETER_HINT": A(MUTED, g["inlay"]),
        "INLINE_PARAMETER_HINT_HIGHLIGHTED": A(INK, g["inlay"]),
        "INLINE_PARAMETER_HINT_CURRENT": A(INK, "bluebonnet-soft"),
        "INLINE_SUGGESTION": A(C, font=2),
        "DOC_CODE_INLINE": A(INK, g["inlay"]),
        "DOC_CODE_BLOCK": A(INK, g["inlay"]),
        "BREADCRUMBS_DEFAULT": A(MUTED),
        "BREADCRUMBS_HOVERED": A(INK, g["hover"]),
        "BREADCRUMBS_CURRENT": A(INK),
        "BREADCRUMBS_INACTIVE": A(MUTED),
        "DIFF_INSERTED": A(bg="success-soft", stripe="success"),
        "DIFF_DELETED": A(bg="danger-soft", stripe="danger"),
        "DIFF_MODIFIED": A(bg="bluebonnet-soft", stripe="bluebonnet"),
        "DIFF_CONFLICT": A(bg="warning-soft", stripe="firewheel"),
        "DELETED_TEXT_ATTRIBUTES": A(MUTED, effect=MUTED, etype=3),
        "LINE_FULL_COVERAGE": A("success"),
        "LINE_PARTIAL_COVERAGE": A("firewheel"),
        "LINE_NONE_COVERAGE": A("danger"),
        "CONSOLE_NORMAL_OUTPUT": A(INK),
        "CONSOLE_ERROR_OUTPUT": A("danger"),
        "CONSOLE_SYSTEM_OUTPUT": A(MUTED),
        "CONSOLE_USER_INPUT": A("success", font=2),
        "LOG_ERROR_OUTPUT": A("danger"), "LOG_WARNING_OUTPUT": A("warning"), "LOG_INFO_OUTPUT": A(INK),
        "LOG_DEBUG_OUTPUT": A(MUTED), "LOG_VERBOSE_OUTPUT": A(MUTED), "LOG_EXPIRED_ENTRY": A(MUTED),
    }


# ANSI colors for the console and terminal, by standard name. Text-safe tokens only, so output stays readable.
ANSI = {
    # Light: normal colors are the text tokens (6.4:1 and up on white), bright ones lighter accents and chart
    # series. Bright yellow is the chart gold, 2.2:1, as low as bright yellow on white always is.
    "light": {"BLACK": INK, "RED": "danger", "GREEN": "success", "YELLOW": "warning", "BLUE": "bluebonnet",
              "MAGENTA": "winecup", "CYAN": F, "WHITE": MUTED,
              "BLACK_BRIGHT": C, "RED_BRIGHT": "paintbrush", "GREEN_BRIGHT": "chart-6", "YELLOW_BRIGHT": "chart-4",
              "BLUE_BRIGHT": "bluebonnet-deep", "MAGENTA_BRIGHT": T, "CYAN_BRIGHT": "chart-3", "WHITE_BRIGHT": "line-strong"},
    # Dark: normal colors are the chart series (4.8 to 5.8:1 on surface), bright ones the text tokens (7.5:1 up),
    # so every pair differs. Bright black is the comment color: dimmer than white, still 6:1.
    "dark": {"BLACK": "line-strong", "RED": "chart-2", "GREEN": "chart-6", "YELLOW": "chart-4", "BLUE": "chart-1",
             "MAGENTA": "chart-8", "CYAN": "chart-3", "WHITE": MUTED,
             "BLACK_BRIGHT": C, "RED_BRIGHT": "paintbrush", "GREEN_BRIGHT": "success", "YELLOW_BRIGHT": "firewheel",
             "BLUE_BRIGHT": "bluebonnet", "MAGENTA_BRIGHT": "winecup", "CYAN_BRIGHT": F, "WHITE_BRIGHT": INK},
}
# The console calls ANSI white GRAY, bright black DARKGRAY and bright white WHITE.
CONSOLE_NAME = {"WHITE": "GRAY", "BLACK_BRIGHT": "DARKGRAY", "WHITE_BRIGHT": "WHITE"}


# ---------- iTerm2 ----------
ANSI_ORDER = ["BLACK", "RED", "GREEN", "YELLOW", "BLUE", "MAGENTA", "CYAN", "WHITE"]


def iterm(theme, hexof):
    """An .itermcolors preset: the IntelliJ console's ANSI colors on the editor ground."""
    g = GROUND[theme]

    def c(role, alpha=1.0):
        h = hexof(role).lstrip("#")
        r, gr, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
        return {"Alpha Component": alpha, "Blue Component": b, "Color Space": "sRGB",
                "Green Component": gr, "Red Component": r}

    names = ANSI_ORDER + [n + "_BRIGHT" for n in ANSI_ORDER]
    out = {f"Ansi {i} Color": c("ansi:" + n) for i, n in enumerate(names)}
    out.update({
        "Background Color": c(g["editor"]),
        "Foreground Color": c(INK),
        "Bold Color": c(INK),
        "Cursor Color": c(INK),
        "Cursor Text Color": c(g["editor"]),
        "Cursor Guide Color": c("bluebonnet-soft", 0.5),
        "Selection Color": c("bluebonnet-soft"),
        "Selected Text Color": c(INK),
        "Link Color": c("bluebonnet"),
        "Match Background Color": c("warning-soft"),
        "Badge Color": c("paintbrush", 0.5),
        "Tab Color": c(g["frame"]),
        "Underline Color": c("bluebonnet"),
    })
    return plistlib.dumps(out, sort_keys=True)


def ij_colors(g):
    return {
        "CARET_COLOR": INK,
        "CARET_ROW_COLOR": g["caret"],
        "SELECTION_BACKGROUND": "bluebonnet-soft",
        "SELECTION_BACKGROUND_INACTIVE": "chart-band",
        "SELECTION_FOREGROUND": None,
        "GUTTER_BACKGROUND": g["editor"],
        "LINE_NUMBERS_COLOR": "line-strong",
        "LINE_NUMBER_ON_CARET_ROW_COLOR": INK,
        "INDENT_GUIDE": "line",
        "SELECTED_INDENT_GUIDE": "line-strong",
        "VISUAL_INDENT_GUIDE": "line",
        "RIGHT_MARGIN_COLOR": "line",
        "SOFT_WRAP_SIGN_COLOR": "line-strong",
        "WHITESPACES": "line-strong",
        "TEARLINE_COLOR": "line",
        "SELECTED_TEARLINE_COLOR": "line-strong",
        "METHOD_SEPARATORS_COLOR": "line",
        "CONSOLE_BACKGROUND_KEY": g["editor"],
        "DOCUMENTATION_COLOR": "surface-raised",
        "LOOKUP_COLOR": "surface-raised",
        "ANNOTATIONS_COLOR": MUTED,
        "ADDED_LINES_COLOR": "success",
        "MODIFIED_LINES_COLOR": "bluebonnet",
        "DELETED_LINES_COLOR": "danger",
        "WHITESPACES_MODIFIED_LINES_COLOR": "line-strong",
        "DIFF_SEPARATORS_BACKGROUND": g["inlay"],
        "FILESTATUS_ADDED": "success",
        "FILESTATUS_MODIFIED": "bluebonnet",
        "FILESTATUS_DELETED": MUTED,
        "FILESTATUS_UNKNOWN": "paintbrush",
        "FILESTATUS_MERGED": "winecup",
    }


def xml_escape(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def icls(theme, title, hexof):
    g = GROUND[theme]
    parent = "Default" if theme == "light" else "Darcula"
    h = lambda role: hexof(role).lstrip("#").lower()
    out = [
        f'<scheme name="{title}" version="142" parent_scheme="{parent}">',
        "  <metaInfo>",
        '    <property name="created">2026-12-18T00:00:00</property>',
        '    <property name="ide">idea</property>',
        '    <property name="ideVersion">2026.3</property>',
        f'    <property name="originalScheme">{title}</property>',
        "  </metaInfo>",
        "  <colors>",
    ]
    for name, role in ij_colors(g).items():
        out.append(f'    <option name="{name}" />' if role is None else f'    <option name="{name}" value="{h(role)}" />')
    out.append("  </colors>")
    out.append("  <attributes>")
    attrs = {**IJ_SYNTAX, **ij_editor(g)}
    for color in ANSI[theme]:
        role = "ansi:" + color
        attrs[f"CONSOLE_{CONSOLE_NAME.get(color, color)}_OUTPUT"] = A(role)
        attrs[f"BLOCK_TERMINAL_{color}"] = A(role)
    for name, a in attrs.items():
        opts = []
        if a["fg"]:
            opts.append(("FOREGROUND", h(a["fg"])))
        if a["bg"]:
            opts.append(("BACKGROUND", h(a["bg"])))
        if a["font"]:
            opts.append(("FONT_TYPE", str(a["font"])))
        if a["effect"]:
            opts.append(("EFFECT_COLOR", h(a["effect"])))
            opts.append(("EFFECT_TYPE", str(a["etype"])))
        if a["stripe"]:
            opts.append(("ERROR_STRIPE_COLOR", h(a["stripe"])))
        out.append(f'    <option name="{xml_escape(name)}">')
        out.append("      <value>")
        out += [f'        <option name="{k}" value="{v}" />' for k, v in opts]
        out.append("      </value>")
        out.append("    </option>")
    out.append("  </attributes>")
    out.append("</scheme>")
    return "\n".join(out) + "\n"


def ui_theme(theme, title, hexof, scheme_path):
    """An Islands-based UI theme: Bluebonnet grounds, rules, selection and brand color. Everything
    not named here comes from Islands Light or Islands Dark."""
    g = GROUND[theme]
    names = ["ink", "ink-muted", "line", "line-strong", "surface", "surface-raised", "surface-sunken",
             "bluebonnet", "bluebonnet-deep", "bluebonnet-soft", "on-bluebonnet", "paintbrush", "firewheel",
             "winecup", "success", "warning", "danger", "chart-band", "warning-soft", "danger-soft", "success-soft"]
    colors = {n: hexof(n) for n in names}
    colors.update({"bb-editor": hexof(g["editor"]), "bb-frame": hexof(g["frame"]), "bb-hover": hexof(g["hover"]), "bb-pressed": hexof(g["pressed"])})
    island = "bb-editor"
    ui = {
        "*": {
            "background": island, "foreground": "ink", "infoForeground": "ink-muted", "acceleratorForeground": "ink-muted",
            "disabledForeground": "line-strong", "disabledText": "line-strong", "inactiveForeground": "ink-muted",
            "selectionBackground": "bluebonnet-soft", "selectionForeground": "ink", "lightSelectionBackground": "bluebonnet-soft",
            "selectionInactiveBackground": "chart-band", "selectionBackgroundInactive": "chart-band", "selectionInactiveForeground": "ink",
            "hoverBackground": "bb-hover", "borderColor": "line", "separatorColor": "line",
            "focusColor": "bluebonnet", "focusedBorderColor": "bluebonnet",
        },
        "MainWindow.background": "bb-frame",
        "MainToolbar": {"background": "bb-frame", "inactiveBackground": "bb-frame", "Icon.background": "bb-frame"},
        "StatusBar": {"background": "bb-frame", "Widget.foreground": "ink-muted", "Breadcrumbs.foreground": "ink-muted"},
        "Island.borderColor": island,
        "ToolWindow": {"background": island, "Header.background": island, "Header.inactiveBackground": island,
                       "Stripe.background": "bb-frame",
                       "Button.selectedBackground": "bluebonnet-soft", "Button.selectedForeground": "bluebonnet"},
        "EditorTabs": {"background": "bb-editor", "underlinedTabBackground": "bluebonnet-soft", "underlinedBorderColor": "bluebonnet",
                       "underlineColor": "bluebonnet", "inactiveUnderlinedTabBackground": "chart-band",
                       "inactiveUnderlinedTabBorderColor": "line-strong", "hoverBackground": "bb-hover"},
        "DefaultTabs.underlineColor": "bluebonnet",
        "TabbedPane.underlineColor": "bluebonnet",
        "ActionButton": {"hoverBackground": "bb-hover", "pressedBackground": "bb-pressed"},
        "Button": {"startBackground": "surface-raised", "endBackground": "surface-raised",
                   "startBorderColor": "line-strong", "endBorderColor": "line-strong", "focusedBorderColor": "bluebonnet",
                   "default.startBackground": "bluebonnet", "default.endBackground": "bluebonnet",
                   "default.startBorderColor": "bluebonnet", "default.endBorderColor": "bluebonnet",
                   "default.foreground": "on-bluebonnet", "default.focusColor": "bluebonnet-deep",
                   "default.focusedBorderColor": "bluebonnet-deep"},
        "Component": {"borderColor": "line-strong", "focusColor": "bluebonnet", "focusedBorderColor": "bluebonnet",
                      "errorFocusColor": "danger", "warningFocusColor": "firewheel"},
        "TextField.background": "surface-raised", "ComboBox.background": "surface-raised", "TextArea.background": "surface-raised",
        "Popup": {"background": "surface-raised", "borderColor": "line-strong"},
        "PopupMenu.background": "surface-raised",
        "CompletionPopup": {"background": "surface-raised", "selectionBackground": "bluebonnet-soft", "matchForeground": "bluebonnet"},
        "ToolTip": {"background": "surface-raised", "foreground": "ink"},
        "HelpTooltip": {"background": "surface-raised", "foreground": "ink"},
        "List": {"background": island, "selectionBackground": "bluebonnet-soft", "selectionInactiveBackground": "chart-band", "hoverBackground": "bb-hover"},
        "Tree": {"background": island, "selectionBackground": "bluebonnet-soft", "selectionInactiveBackground": "chart-band", "hoverBackground": "bb-hover"},
        "Table": {"background": island, "selectionBackground": "bluebonnet-soft", "selectionInactiveBackground": "chart-band"},
        "Link": {"activeForeground": "bluebonnet", "hoverForeground": "bluebonnet-deep", "pressedForeground": "bluebonnet-deep", "visitedForeground": "winecup"},
        "ProgressBar": {"progressColor": "bluebonnet", "indeterminateStartColor": "bluebonnet", "indeterminateEndColor": "bluebonnet-soft"},
        "SearchMatch": {"startBackground": "firewheel", "endBackground": "firewheel"},
        "Counter": {"background": "bluebonnet", "foreground": "on-bluebonnet"},
        "Notification": {"background": "surface-raised", "borderColor": "line-strong",
                         "errorBackground": "danger-soft", "errorBorderColor": "danger"},
        "ValidationTooltip": {"errorBackground": "danger-soft", "errorBorderColor": "danger",
                              "warningBackground": "warning-soft", "warningBorderColor": "firewheel"},
    }
    return {
        "name": title,
        "dark": theme == "dark",
        "author": "Dan Watt",
        "parentTheme": "Islands Light" if theme == "light" else "Islands Dark",
        "editorScheme": scheme_path,
        "colors": colors,
        "ui": ui,
        "icons": {"ColorPalette": {
            "Checkbox.Background.Selected": colors["bluebonnet"], "Checkbox.Border.Selected": colors["bluebonnet"],
            "Checkbox.Foreground.Selected": colors["on-bluebonnet"], "Checkbox.Focus.Wide": colors["bluebonnet"],
        }},
    }


# The plugin's version is the design-system version plus this number. Bump it when the themes change,
# so IDEs that added updatePlugins.xml as a custom plugin repository offer the update.
PLUGIN_PATCH = 6
BASE = PAGE.rsplit("/", 1)[0]
REPO_URL = f"{BASE}/themes/intellij/updatePlugins.xml"
JAR_URL = f"{BASE}/themes/intellij/bluebonnet-intellij.jar"

# A custom plugin repository: IntelliJ only updates (and stops warning about) a plugin installed from disk
# when Marketplace or a repository it knows lists it. Settings > Plugins > gear > Manage Plugin Repositories.
REPO_XML = """<?xml version="1.0" encoding="UTF-8"?>
<plugins>
  <plugin id="org.danwatt.bluebonnet-theme" url="{jar}" version="{version}">
    <idea-version since-build="253"/>
    <name>Bluebonnet Theme</name>
    <vendor url="https://github.com/danwatt">Dan Watt</vendor>
    <description>Light and dark themes in the colors of the Bluebonnet design system and its palettes.</description>
  </plugin>
</plugins>
"""

PLUGIN_XML = """<idea-plugin>
  <id>org.danwatt.bluebonnet-theme</id>
  <name>Bluebonnet Theme</name>
  <version>{version}</version>
  <vendor url="https://github.com/danwatt">Dan Watt</vendor>
  <description><![CDATA[
    Light and dark themes in the colors of the Bluebonnet design system: bluebonnet blue keywords,
    live oak strings, winecup numbers, agave functions and verbena types, every one at least 4.5:1
    on the editor background. Built on Islands Light and Islands Dark. Also every Bluebonnet palette
    ({names}), light and dark.
    <a href="{page}">Specimen and source</a>.
  ]]></description>
  <idea-version since-build="253"/>
  <depends>com.intellij.modules.platform</depends>
  <extensions defaultExtensionNs="com.intellij">
{providers}
  </extensions>
</idea-plugin>
"""


# ---------- VS Code ----------
# TextMate scopes, in the same roles as the highlight.js and IntelliJ themes. VS Code picks the most
# specific matching selector, so "keyword.operator" (ink) beats "keyword" (keyword color).
VSC_TOKENS = [
    (["keyword", "storage.type", "storage.modifier", "keyword.operator.new", "keyword.operator.expression",
      "keyword.operator.logical.python", "keyword.operator.word", "keyword.operator.wordlike", "keyword.control",
      "markup.heading", "entity.name.section", "punctuation.definition.heading"], K, "bold"),
    (["string", "string.regexp", "markup.inline.raw", "markup.fenced_code.block", "string.quoted.docstring"], S, ""),
    (["constant.numeric", "constant.language", "constant.character", "constant.character.escape", "constant.other.symbol",
      "constant.other.color", "support.constant", "markup.list punctuation.definition.list", "keyword.other.unit"], N, ""),
    (["constant.character.escape"], N, "bold"),
    (["comment", "punctuation.definition.comment", "string.quoted.docstring.multi.python"], C, "italic"),
    (["comment keyword.other.documentation", "comment storage.type.class", "comment.block.documentation storage.type",
      "comment.block.documentation keyword", "comment.block.documentation entity.name.tag"], C, "bold italic"),
    (["entity.name.function", "support.function", "meta.function-call.generic", "entity.other.attribute-name",
      "support.type.property-name", "meta.object-literal.key", "entity.name.tag.yaml", "variable.other.env"], F, ""),
    (["support.function.builtin", "support.function.magic", "entity.name.type", "entity.name.class", "entity.name.namespace.rust",
      "support.class", "support.type", "entity.other.inherited-class", "storage.type.primitive", "storage.type.built-in",
      "storage.type.java", "storage.type.generic.java", "storage.type.object.array.java", "storage.type.cs", "storage.type.go",
      "storage.type.numeric.go", "storage.type.string.go", "storage.type.boolean.go", "storage.type.rust", "storage.type.sql",
      "entity.name.tag", "meta.decorator", "punctuation.decorator", "storage.type.annotation", "punctuation.definition.annotation",
      "meta.attribute.rust", "entity.name.function.preprocessor", "meta.preprocessor", "keyword.control.directive",
      "keyword.other.important.css"], T, ""),
    (["variable", "variable.parameter", "variable.other", "variable.language", "variable.other.property", "keyword.operator",
      "punctuation", "meta.brace", "meta.embedded", "meta.template.expression", "source", "support.variable",
      "support.type.property-name.json punctuation", "entity.name.namespace", "storage.type.function.arrow"], INK, ""),
    (["punctuation.definition.string", "punctuation.definition.string.begin", "punctuation.definition.string.end"], S, ""),
    (["punctuation.section.embedded", "punctuation.definition.template-expression"], K, ""),
    (["support.type.property-name.json"], F, ""),
    (["variable.other.global", "variable.other.static"], INK, "italic"),
    (["markup.inserted", "punctuation.definition.inserted"], "success", ""),
    (["markup.deleted", "punctuation.definition.deleted"], "danger", ""),
    (["markup.changed"], "bluebonnet", ""),
    (["markup.italic"], None, "italic"),
    (["markup.bold"], None, "bold"),
    (["markup.underline.link", "string.other.link", "markup.underline"], "bluebonnet", "underline"),
    (["meta.diff.header", "meta.diff.range"], MUTED, ""),
    (["invalid", "invalid.illegal"], "danger", "underline"),
    (["invalid.deprecated"], MUTED, "strikethrough"),
]


def vscode_theme(theme, title, hexof):
    """A VS Code color theme: workbench grounds and chrome from the same tokens as the IntelliJ theme,
    syntax from VSC_TOKENS, terminal from ANSI."""
    g = GROUND[theme]
    h = lambda role, alpha="": hexof(role) + alpha
    ed, frame, hover = h(g["editor"]), h(g["frame"]), h(g["hover"])
    raised = h("surface-raised")
    c = {
        # base
        "foreground": h(INK), "descriptionForeground": h(MUTED), "disabledForeground": h("line-strong"),
        "errorForeground": h("danger"), "focusBorder": h("bluebonnet"), "contrastBorder": "#00000000",
        "selection.background": h("bluebonnet-soft"), "widget.shadow": "#00000033", "widget.border": h("line"),
        "icon.foreground": h(MUTED), "sash.hoverBorder": h("bluebonnet"),
        "textLink.foreground": h("bluebonnet"), "textLink.activeForeground": h("bluebonnet-deep"),
        "textPreformat.foreground": h(S), "textPreformat.background": h("chart-band"),
        "textBlockQuote.background": h("surface-sunken"), "textBlockQuote.border": h("line-strong"),
        "textCodeBlock.background": h("surface-sunken"), "textSeparator.foreground": h("line"),
        # window chrome
        "titleBar.activeBackground": frame, "titleBar.activeForeground": h(INK),
        "titleBar.inactiveBackground": frame, "titleBar.inactiveForeground": h(MUTED), "titleBar.border": h("line"),
        "activityBar.background": frame, "activityBar.foreground": h(INK), "activityBar.inactiveForeground": h(MUTED),
        "activityBar.activeBorder": h("bluebonnet"), "activityBar.border": h("line"),
        "activityBarBadge.background": h("bluebonnet"), "activityBarBadge.foreground": h("on-bluebonnet"),
        "sideBar.background": frame, "sideBar.foreground": h(INK), "sideBar.border": h("line"),
        "sideBarTitle.foreground": h(MUTED), "sideBarSectionHeader.background": frame,
        "sideBarSectionHeader.foreground": h(INK), "sideBarSectionHeader.border": h("line"),
        "statusBar.background": frame, "statusBar.foreground": h(MUTED), "statusBar.border": h("line"),
        "statusBar.noFolderBackground": frame, "statusBar.debuggingBackground": h("paintbrush"),
        "statusBar.debuggingForeground": h("on-bluebonnet"), "statusBarItem.hoverBackground": hover,
        "statusBarItem.remoteBackground": h("bluebonnet"), "statusBarItem.remoteForeground": h("on-bluebonnet"),
        "statusBarItem.errorBackground": h("danger"), "statusBarItem.errorForeground": h("on-bluebonnet"),
        "panel.background": ed, "panel.border": h("line"),
        "panelTitle.activeForeground": h(INK), "panelTitle.inactiveForeground": h(MUTED), "panelTitle.activeBorder": h("bluebonnet"),
        "editorGroup.border": h("line"), "editorGroupHeader.tabsBackground": frame, "editorGroupHeader.tabsBorder": h("line"),
        "tab.activeBackground": ed, "tab.activeForeground": h(INK), "tab.activeBorderTop": h("bluebonnet"),
        "tab.inactiveBackground": frame, "tab.inactiveForeground": h(MUTED), "tab.border": h("line"),
        "tab.hoverBackground": hover, "tab.unfocusedActiveBorderTop": h("line-strong"),
        "tab.unfocusedActiveForeground": h(MUTED), "tab.unfocusedInactiveForeground": h(MUTED),
        "breadcrumb.foreground": h(MUTED), "breadcrumb.focusForeground": h(INK), "breadcrumb.activeSelectionForeground": h(INK),
        "breadcrumb.background": ed,
        # controls
        "button.background": h("bluebonnet"), "button.foreground": h("on-bluebonnet"), "button.hoverBackground": h("bluebonnet-deep"),
        "button.secondaryBackground": raised, "button.secondaryForeground": h(INK), "button.secondaryHoverBackground": hover,
        "button.border": "#00000000",
        "input.background": raised, "input.foreground": h(INK), "input.border": h("line-strong"),
        "input.placeholderForeground": h(MUTED), "inputOption.activeBorder": h("bluebonnet"),
        "inputOption.activeBackground": h("bluebonnet-soft"), "inputOption.activeForeground": h(INK),
        "inputValidation.errorBackground": h("danger-soft"), "inputValidation.errorBorder": h("danger"),
        "inputValidation.warningBackground": h("warning-soft"), "inputValidation.warningBorder": h("firewheel"),
        "inputValidation.infoBackground": h("bluebonnet-soft"), "inputValidation.infoBorder": h("bluebonnet"),
        "dropdown.background": raised, "dropdown.border": h("line-strong"), "dropdown.foreground": h(INK),
        "checkbox.background": raised, "checkbox.border": h("line-strong"), "checkbox.foreground": h(INK),
        "badge.background": h("bluebonnet"), "badge.foreground": h("on-bluebonnet"),
        "progressBar.background": h("bluebonnet"),
        "scrollbarSlider.background": h("line-strong", "55"), "scrollbarSlider.hoverBackground": h("line-strong", "99"),
        "scrollbarSlider.activeBackground": h("line-strong", "cc"), "scrollbar.shadow": "#00000000",
        "list.activeSelectionBackground": h("bluebonnet-soft"), "list.activeSelectionForeground": h(INK),
        "list.activeSelectionIconForeground": h(INK), "list.inactiveSelectionBackground": h("chart-band"),
        "list.inactiveSelectionForeground": h(INK), "list.hoverBackground": hover, "list.hoverForeground": h(INK),
        "list.focusOutline": h("bluebonnet"), "list.focusBackground": h("bluebonnet-soft"),
        "list.highlightForeground": h("bluebonnet"), "list.errorForeground": h("danger"), "list.warningForeground": h("warning"),
        "tree.indentGuidesStroke": h("line"),
        "menu.background": raised, "menu.foreground": h(INK), "menu.border": h("line-strong"),
        "menu.selectionBackground": h("bluebonnet-soft"), "menu.selectionForeground": h(INK), "menu.separatorBackground": h("line"),
        "quickInput.background": raised, "quickInput.foreground": h(INK),
        "quickInputList.focusBackground": h("bluebonnet-soft"), "quickInputList.focusForeground": h(INK),
        "pickerGroup.foreground": h("bluebonnet"), "pickerGroup.border": h("line"),
        "keybindingLabel.background": h("chart-band"), "keybindingLabel.foreground": h(INK),
        "keybindingLabel.border": h("line"), "keybindingLabel.bottomBorder": h("line-strong"),
        "notifications.background": raised, "notifications.foreground": h(INK), "notifications.border": h("line-strong"),
        "notificationCenterHeader.background": frame, "notificationLink.foreground": h("bluebonnet"),
        "notificationsErrorIcon.foreground": h("danger"), "notificationsWarningIcon.foreground": h("warning"),
        "notificationsInfoIcon.foreground": h("bluebonnet"),
        "editorWidget.background": raised, "editorWidget.foreground": h(INK), "editorWidget.border": h("line-strong"),
        "editorSuggestWidget.background": raised, "editorSuggestWidget.border": h("line-strong"),
        "editorSuggestWidget.foreground": h(INK), "editorSuggestWidget.selectedBackground": h("bluebonnet-soft"),
        "editorSuggestWidget.selectedForeground": h(INK), "editorSuggestWidget.highlightForeground": h("bluebonnet"),
        "editorSuggestWidget.focusHighlightForeground": h("bluebonnet"),
        "editorHoverWidget.background": raised, "editorHoverWidget.border": h("line-strong"),
        "debugToolBar.background": raised,
        # editor
        "editor.background": ed, "editor.foreground": h(INK),
        "editorLineNumber.foreground": h(C), "editorLineNumber.activeForeground": h(INK),
        "editorCursor.foreground": h("bluebonnet"), "editorCursor.background": ed,
        "editor.lineHighlightBackground": h(g["caret"]), "editor.lineHighlightBorder": "#00000000",
        "editor.selectionBackground": h("bluebonnet-soft"), "editor.inactiveSelectionBackground": h("chart-band"),
        "editor.selectionHighlightBackground": h("bluebonnet-soft", "99"), "editor.selectionHighlightBorder": "#00000000",
        "editor.wordHighlightBackground": h("chart-band"), "editor.wordHighlightStrongBackground": h("bluebonnet-soft"),
        "editor.findMatchBackground": h("warning-soft"), "editor.findMatchBorder": h("firewheel"),
        "editor.findMatchHighlightBackground": h("warning-soft"), "editor.findMatchHighlightBorder": "#00000000",
        "editor.findRangeHighlightBackground": h("chart-band", "88"),
        "editor.rangeHighlightBackground": h("chart-band", "88"),
        "editor.hoverHighlightBackground": h("bluebonnet-soft", "88"),
        "editorLink.activeForeground": h("bluebonnet"),
        "editorWhitespace.foreground": h("line"), "editorRuler.foreground": h("line"),
        "editorIndentGuide.background1": h("line"), "editorIndentGuide.activeBackground1": h("line-strong"),
        "editorBracketMatch.background": h("bluebonnet-soft"), "editorBracketMatch.border": h("bluebonnet"),
        "editorBracketHighlight.foreground1": h(INK), "editorBracketHighlight.foreground2": h(K),
        "editorBracketHighlight.foreground3": h(F), "editorBracketHighlight.foreground4": h(N),
        "editorBracketHighlight.foreground5": h(T), "editorBracketHighlight.foreground6": h(S),
        "editorBracketHighlight.unexpectedBracket.foreground": h("danger"),
        "editorCodeLens.foreground": h(MUTED),
        "editorInlayHint.background": h(g["inlay"]), "editorInlayHint.foreground": h(MUTED),
        "editorError.foreground": h("danger"), "editorWarning.foreground": h("warning"), "editorInfo.foreground": h("bluebonnet"),
        "editorHint.foreground": h(MUTED),
        "editorGutter.background": ed, "editorGutter.addedBackground": h("success"),
        "editorGutter.modifiedBackground": h("bluebonnet"), "editorGutter.deletedBackground": h("danger"),
        "editorGutter.foldingControlForeground": h(MUTED),
        "editorOverviewRuler.border": "#00000000", "editorOverviewRuler.errorForeground": h("danger"),
        "editorOverviewRuler.warningForeground": h("warning"), "editorOverviewRuler.findMatchForeground": h("firewheel"),
        "editorOverviewRuler.addedForeground": h("success"), "editorOverviewRuler.modifiedForeground": h("bluebonnet"),
        "editorOverviewRuler.deletedForeground": h("danger"),
        "editorStickyScroll.background": ed, "editorStickyScrollHover.background": hover,
        "minimap.findMatchHighlight": h("firewheel"), "minimap.selectionHighlight": h("bluebonnet-soft"),
        "peekView.border": h("bluebonnet"), "peekViewEditor.background": h(g["caret"]),
        "peekViewResult.background": frame, "peekViewTitle.background": frame,
        "peekViewEditor.matchHighlightBackground": h("warning-soft"), "peekViewResult.matchHighlightBackground": h("warning-soft"),
        "peekViewResult.selectionBackground": h("bluebonnet-soft"), "peekViewResult.selectionForeground": h(INK),
        "diffEditor.insertedLineBackground": h("success-soft", "aa"), "diffEditor.insertedTextBackground": h("success-soft"),
        "diffEditor.removedLineBackground": h("danger-soft", "aa"), "diffEditor.removedTextBackground": h("danger-soft"),
        "diffEditor.diagonalFill": h("line"),
        "merge.currentHeaderBackground": h("success-soft"), "merge.incomingHeaderBackground": h("bluebonnet-soft"),
        # source control
        "gitDecoration.addedResourceForeground": h("success"), "gitDecoration.untrackedResourceForeground": h("success"),
        "gitDecoration.modifiedResourceForeground": h("bluebonnet"), "gitDecoration.deletedResourceForeground": h("danger"),
        "gitDecoration.renamedResourceForeground": h(F), "gitDecoration.ignoredResourceForeground": h("line-strong"),
        "gitDecoration.conflictingResourceForeground": h("paintbrush"),
        "gitDecoration.submoduleResourceForeground": h(T),
        # terminal
        "terminal.background": ed, "terminal.foreground": h(INK), "terminal.selectionBackground": h("bluebonnet-soft"),
        "terminalCursor.foreground": h(INK), "terminal.border": h("line"),
        "terminalCommandDecoration.successBackground": h("success"), "terminalCommandDecoration.errorBackground": h("danger"),
        "terminalCommandDecoration.defaultBackground": h("line-strong"),
    }
    names = ANSI_ORDER + [n + "_BRIGHT" for n in ANSI_ORDER]
    for n in names:
        base = n.replace("_BRIGHT", "").capitalize()
        c["terminal.ansi" + ("Bright" if n.endswith("_BRIGHT") else "") + base] = h("ansi:" + n)
    rules = []
    for scopes, role, style in VSC_TOKENS:
        s = {}
        if role:
            s["foreground"] = h(role)
        if style or role in (INK, S, N, F, T, C):
            s["fontStyle"] = style
        rules.append({"scope": scopes, "settings": s})
    return {
        "$schema": "vscode://schemas/color-theme",
        "name": title,
        "type": theme,
        "semanticHighlighting": True,
        "colors": c,
        "tokenColors": rules,
        "semanticTokenColors": {
            "variable.defaultLibrary": {"foreground": h(INK)},
            "function.defaultLibrary": {"foreground": h(T)},
            "*.static": {"italic": True},
            "*.deprecated": {"strikethrough": True},
            "enumMember": {"foreground": h(N)},
            "typeParameter": {"foreground": h(T)},
        },
    }


VSCODE_PATCH = 4
VSIX_URL = f"{BASE}/themes/vscode/bluebonnet-theme.vsix"
VSC_README = """# Bluebonnet Theme

Light and dark color themes from the Bluebonnet design system: the same code colors as its syntax
highlighting page, highlight.js themes and IntelliJ schemes, with Bluebonnet grounds and chrome.
Every Bluebonnet palette ({names}) comes in light and dark too.

Built from `tokens.json` by `code_themes.py`. See {page}
"""
CONTENT_TYPES = """<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension=".json" ContentType="application/json"/><Default Extension=".vsixmanifest" ContentType="text/xml"/><Default Extension=".md" ContentType="text/markdown"/></Types>
"""
VSIX_MANIFEST = """<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="bluebonnet-theme" Version="{version}" Publisher="danwatt"/>
    <DisplayName>Bluebonnet Theme</DisplayName>
    <Description xml:space="preserve">{description}</Description>
    <Tags>theme,color-theme,light,dark</Tags>
    <Categories>Themes</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="{engine}"/>
      <Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value=""/>
      <Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value=""/>
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="ui,workspace"/>
      <Property Id="Microsoft.VisualStudio.Code.LocalizedLanguages" Value=""/>
      <Property Id="Microsoft.VisualStudio.Services.Links.Source" Value="https://github.com/danwatt/ai-experiments.git"/>
      <Property Id="Microsoft.VisualStudio.Services.Links.Learn" Value="{page}"/>
    </Properties>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code"/>
  </Installation>
  <Dependencies/>
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/>
  </Assets>
</PackageManifest>
"""


def NAMES(tokens):
    return ", ".join(p["name"] for p in tokens["palettes"]["list"])


def vscode_package(version, variants):
    description = "Light and dark themes from the Bluebonnet design system, named for Texas wildflowers, and one pair per Bluebonnet palette."
    pkg = {
        "name": "bluebonnet-theme",
        "displayName": "Bluebonnet Theme",
        "description": description,
        "version": version,
        "publisher": "danwatt",
        "author": {"name": "Dan Watt", "url": "https://github.com/danwatt"},
        "homepage": PAGE,
        "repository": {"type": "git", "url": "https://github.com/danwatt/ai-experiments.git"},
        "engines": {"vscode": "^1.80.0"},
        "categories": ["Themes"],
        "keywords": ["theme", "color-theme", "light", "dark", "bluebonnet"],
        "contributes": {"themes": [
            {"label": title, "uiTheme": "vs" if t == "light" else "vs-dark",
             "path": f"./themes/{slug}-color-theme.json"} for slug, title, t in variants
        ]},
    }
    manifest = VSIX_MANIFEST.format(version=version, description=description, engine=pkg["engines"]["vscode"], page=PAGE)
    return pkg, manifest


NEUTRAL = {INK, MUTED, "line-strong", C}


def variants(tokens, resolve):
    """(slug prefix, title prefix, palette name or None, hexof(role, theme)) for Bluebonnet and each palette.

    A palette's tokens come from its entry in tokens.json, aliases resolved through it. ANSI colors keep their
    hue in every palette (red stays red): the colored ones are Bluebonnet's, with their lightness moved so
    each keeps the contrast it has on Bluebonnet's editor ground; the neutral ones are the palette's."""
    from palettes import contrast, readable  # noqa: E402

    raw = {t["name"]: t["value"] for t in tokens["color"]["tokens"]}

    def ansi(t, n, res):
        role = ANSI[t][n]
        if res is resolve or role in NEUTRAL:
            return res(role, t)
        h, ground = resolve(role, t), resolve(GROUND[t]["editor"], t)
        need, bg = contrast(h, ground) - 0.02, res(GROUND[t]["editor"], t)
        return h if contrast(h, bg) >= need else readable(h, [bg], need)

    def hexof_for(res):
        return lambda role, t: ansi(t, role[5:], res) if role.startswith("ansi:") else res(role, t)

    out = [("bluebonnet", "Bluebonnet", None, hexof_for(resolve))]
    for pal in tokens.get("palettes", {}).get("list", []):
        vals = pal["values"]

        def res(name, t, vals=vals):
            v = raw[name]
            if isinstance(v, str) and v.startswith("{"):
                return res(v[1:-1], t, vals)
            return vals[name][t] if name in vals else resolve(name, t)
        out.append((f"bluebonnet-{pal['id']}", f"Bluebonnet {pal['name']}", pal["name"], hexof_for(res)))
    return out


def build(tokens, resolve, out_dir, root):
    version = tokens["version"]
    themes = [t["id"] for t in tokens["color"]["themes"]][:2]
    every = variants(tokens, resolve)
    # (file slug, title, theme, palette name, hexof(role)) for every light and dark theme
    flat = [(f"{slug}-{t}", f"{title} {t.capitalize()}", t, pname, (lambda role, t=t, hx=hx: hx(role, t)))
            for slug, title, pname, hx in every for t in themes]

    # 1. Bluebonnet add-on stylesheet
    # @doc blocks are for docs.py; the stylesheet pages load leaves them out (build.py does the same for components.css).
    src = re.sub(r"/\* @doc [\w-]+\n.*?\*/\n?", "", (root / "src" / "code.css").read_text(), flags=re.S)
    generated = hljs_rules(lambda role: f"var(--{role})")
    css = (
        f"/* {tokens['name']} {version} code add-on, built from src/code.css and code_themes.py by build.py. Do not edit by hand. */\n\n"
        + src
        + "\n/* ---------- highlight.js ---------- */\n"
        "/* Run highlight.js with no theme of its own: these rules color its scopes with the code-* tokens. */\n"
        ".hljs { color: var(--ink); }\n\n"
        + generated
    )
    (out_dir / "bluebonnet-code.css").write_text(css)

    # 2. highlight.js themes
    hl = root / "themes" / "highlightjs"
    hl.mkdir(parents=True, exist_ok=True)
    for slug, title, t, pname, hexof in flat:
        (hl / f"{slug}.css").write_text(hljs_file(t, hexof, title, pname))

    # 3. IntelliJ schemes, UI themes and the plugin jar (every theme in one plugin)
    ij = root / "themes" / "intellij"
    ij.mkdir(parents=True, exist_ok=True)
    files, providers = {}, []
    for slug, title, t, pname, hexof in flat:
        scheme = icls(t, title, hexof)
        (ij / f"{title}.icls").write_text(scheme)
        files[f"themes/{slug}.xml"] = scheme
        theme_json = json.dumps(ui_theme(t, title, hexof, f"/themes/{slug}.xml"), indent=2) + "\n"
        (ij / f"{slug}.theme.json").write_text(theme_json)
        files[f"themes/{slug}.theme.json"] = theme_json
        providers.append(f'    <themeProvider id="org.danwatt.{slug.replace("-", ".")}" path="/themes/{slug}.theme.json"/>')
    plugin_version = f"{version}.{PLUGIN_PATCH}"
    files["META-INF/plugin.xml"] = PLUGIN_XML.format(version=plugin_version, page=PAGE, providers="\n".join(providers), names=NAMES(tokens))
    (ij / "updatePlugins.xml").write_text(REPO_XML.format(jar=JAR_URL, version=plugin_version))
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name in ["META-INF/plugin.xml"] + sorted(k for k in files if k != "META-INF/plugin.xml"):
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 18, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, files[name])
    (ij / "bluebonnet-intellij.jar").write_bytes(buf.getvalue())

    # 4. iTerm2
    it = root / "themes" / "iterm"
    it.mkdir(parents=True, exist_ok=True)
    for slug, title, t, pname, hexof in flat:
        (it / f"{title}.itermcolors").write_bytes(iterm(t, hexof))

    # 5. VS Code: the unpacked extension and a .vsix (a zip in the Open Packaging layout vsce writes)
    vs = root / "themes" / "vscode"
    (vs / "themes").mkdir(parents=True, exist_ok=True)
    pkg, manifest = vscode_package(f"{version}.{VSCODE_PATCH}", [(slug, title, t) for slug, title, t, _, _ in flat])
    ext = {"package.json": json.dumps(pkg, indent=2) + "\n", "README.md": VSC_README.format(page=PAGE, names=NAMES(tokens))}
    for slug, title, t, pname, hexof in flat:
        ext[f"themes/{slug}-color-theme.json"] = json.dumps(vscode_theme(t, title, hexof), indent=2) + "\n"
    for name, text in ext.items():
        (vs / name).write_text(text)
    vsix = {"[Content_Types].xml": CONTENT_TYPES, "extension.vsixmanifest": manifest}
    vsix.update({f"extension/{k}": v for k, v in ext.items()})
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name in sorted(vsix, key=lambda n: (not n.startswith("[") and n != "extension.vsixmanifest", n)):
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 19, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, vsix[name])
    (vs / "bluebonnet-theme.vsix").write_bytes(buf.getvalue())
    print(f"wrote {out_dir.relative_to(root)}/bluebonnet-code.css and {len(flat)} themes each in themes/highlightjs, intellij, iterm, vscode")
