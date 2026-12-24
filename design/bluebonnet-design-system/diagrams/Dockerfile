# D2 (https://d2lang.com, MPL-2.0) and the fonts Bluebonnet uses, so D2 measures text at the width the page draws it.
FROM terrastruct/d2:v0.10.1@sha256:2fab3bef7fadc0f6ae56ded6ec2fac23ababdbacea5178d804af5c340a354daf AS d2

FROM python:3.12-slim
COPY --from=d2 /usr/local/bin/d2 /usr/local/bin/d2
# IBM Plex, SIL Open Font License, from the Google Fonts repository at a fixed commit.
RUN mkdir -m 755 /fonts
ARG FONTS=https://raw.githubusercontent.com/google/fonts/e727fafe8e8a5d518972286d9763a32fdfbe2b91/ofl
ADD --chmod=644 --checksum=sha256:e7437c072eef2ef592ae6f2beb0000446287385907abb57ac1cf07bcbaa2aa33 ${FONTS}/ibmplexsanscondensed/IBMPlexSansCondensed-Regular.ttf /fonts/regular.ttf
ADD --chmod=644 --checksum=sha256:a0320e60c17926c4e210dfdb3b1a346991f35f83b471daf55537ee79cbcb7c7f ${FONTS}/ibmplexsanscondensed/IBMPlexSansCondensed-Italic.ttf /fonts/italic.ttf
ADD --chmod=644 --checksum=sha256:a081ca60548aea14100757a2d6fe71ca60fd90ebce779c9a8ae5a0c8fb4526d4 ${FONTS}/ibmplexsanscondensed/IBMPlexSansCondensed-SemiBold.ttf /fonts/semibold.ttf
ADD --chmod=644 --checksum=sha256:6a3412f058c7d8dfd9170c41e85ade48e5156ecb89356110ca57a0a27734af46 ${FONTS}/ibmplexmono/IBMPlexMono-Regular.ttf /fonts/mono.ttf
WORKDIR /work
ENTRYPOINT ["python3", "-I", "/bluebonnet/diagrams/render.py"]
