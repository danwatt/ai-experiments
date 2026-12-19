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


def hljs_file(theme, color, title):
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
    "light": {"BLACK": INK, "RED": "danger", "GREEN": "success", "YELLOW": "warning", "BLUE": "bluebonnet",
              "MAGENTA": "winecup", "CYAN": F, "WHITE": MUTED,
              "BLACK_BRIGHT": "line-strong", "RED_BRIGHT": "paintbrush", "GREEN_BRIGHT": S, "YELLOW_BRIGHT": "warning",
              "BLUE_BRIGHT": "bluebonnet-deep", "MAGENTA_BRIGHT": T, "CYAN_BRIGHT": F, "WHITE_BRIGHT": MUTED},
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
    out = {f"Ansi {i} Color": c(ANSI[theme][n]) for i, n in enumerate(names)}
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
    for color, role in ANSI[theme].items():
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
PLUGIN_PATCH = 1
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
    <description>Light and dark themes in the colors of the Bluebonnet design system.</description>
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
    on the editor background. Built on Islands Light and Islands Dark.
    <a href="{page}">Specimen and source</a>.
  ]]></description>
  <idea-version since-build="253"/>
  <depends>com.intellij.modules.platform</depends>
  <extensions defaultExtensionNs="com.intellij">
    <themeProvider id="org.danwatt.bluebonnet.light" path="/themes/bluebonnet-light.theme.json"/>
    <themeProvider id="org.danwatt.bluebonnet.dark" path="/themes/bluebonnet-dark.theme.json"/>
  </extensions>
</idea-plugin>
"""


def build(tokens, resolve, out_dir, root):
    version = tokens["version"]
    themes = [t["id"] for t in tokens["color"]["themes"]][:2]
    titles = {"light": "Bluebonnet Light", "dark": "Bluebonnet Dark"}

    # 1. Bluebonnet add-on stylesheet
    src = (root / "src" / "code.css").read_text()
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
    for t in themes:
        (hl / f"bluebonnet-{t}.css").write_text(hljs_file(t, lambda role, t=t: resolve(role, t), titles[t]))

    # 3. IntelliJ schemes, UI themes and the plugin jar
    ij = root / "themes" / "intellij"
    ij.mkdir(parents=True, exist_ok=True)
    files = {}
    for t in themes:
        hexof = lambda role, t=t: resolve(role, t)
        scheme = icls(t, titles[t], hexof)
        (ij / f"{titles[t]}.icls").write_text(scheme)
        files[f"themes/bluebonnet-{t}.xml"] = scheme
        theme_json = json.dumps(ui_theme(t, titles[t], hexof, f"/themes/bluebonnet-{t}.xml"), indent=2) + "\n"
        (ij / f"bluebonnet-{t}.theme.json").write_text(theme_json)
        files[f"themes/bluebonnet-{t}.theme.json"] = theme_json
    plugin_version = f"{version}.{PLUGIN_PATCH}"
    files["META-INF/plugin.xml"] = PLUGIN_XML.format(version=plugin_version, page=PAGE)
    (ij / "updatePlugins.xml").write_text(REPO_XML.format(jar=JAR_URL, version=plugin_version))
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name in ["META-INF/plugin.xml"] + sorted(k for k in files if k != "META-INF/plugin.xml"):
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 18, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, files[name])
    (ij / "bluebonnet-intellij.jar").write_bytes(buf.getvalue())

    # 4. iTerm2 (dark only for now; add "light" to the loop for a light preset)
    it = root / "themes" / "iterm"
    it.mkdir(parents=True, exist_ok=True)
    for t in ["dark"]:
        (it / f"{titles[t]}.itermcolors").write_bytes(iterm(t, lambda role, t=t: resolve(role, t)))
    print(f"wrote {out_dir.relative_to(root)}/bluebonnet-code.css, themes/highlightjs/*.css, themes/intellij/*, themes/iterm/*")
