% SPDX-License-Identifier: CPAL-1.0
%
% MSA deterministic first-stage rules.
% The JS adapter supplies source characters, morphology analyses and syntax facts.
% Datalog derives actions only; it does not guess or select a morphological parse.

:- predicate_type(article_analysis_id, [integer, integer]).
:- predicate_type(prefix_analysis_id, [integer, integer]).
:- predicate_type(analysis_article_split, [integer, integer, integer]).
:- predicate_type(analysis_bound_preposition, [integer, integer, integer, string]).
:- predicate_type(sun_letter, [integer, integer]).
:- predicate_type(no_shadda, [integer, integer]).
:- predicate_type(no_sukun, [integer, integer]).
:- predicate_type(no_vowel, [integer, integer]).
:- predicate_type(no_tanwin, [integer, integer]).
:- predicate_type(no_dead_mother, [integer, integer]).
:- predicate_type(no_silent_letter, [integer, integer]).

:- predicate_type(article_split_candidate, [integer, integer]).
:- predicate_type(bound_preposition_candidate, [integer, integer, string]).
:- predicate_type(missing_article_split, [integer, integer]).
:- predicate_type(confirmed_article_split, [integer, integer]).
:- predicate_type(missing_bound_preposition, [integer, integer, string]).
:- predicate_type(confirmed_bound_preposition, [integer, integer, string]).
:- predicate_type(recover_article_shadda, [integer, integer]).
:- predicate_type(recover_bound_preposition_vowel, [integer, integer, string]).

% A morphology split is accepted only when every surviving analysis contains
% the same distinct article lam and stem position.
article_split_candidate(Word, Stem) :-
    analysis_article_split(Word, Analysis, Stem).

missing_article_split(Word, Stem) :-
    article_split_candidate(Word, Stem),
    article_analysis_id(Word, Analysis),
    not analysis_article_split(Word, Analysis, Stem).

confirmed_article_split(Word, Stem) :-
    article_split_candidate(Word, Stem),
    not missing_article_split(Word, Stem).

recover_article_shadda(Word, Stem) :-
    confirmed_article_split(Word, Stem),
    sun_letter(Word, Stem),
    no_shadda(Word, Stem),
    no_sukun(Word, Stem).

% A bound prefix is accepted only when every surviving analysis agrees on
% its position and vowel. A missing or conflicting segment blocks recovery.
bound_preposition_candidate(Word, Position, Vowel) :-
    analysis_bound_preposition(Word, Analysis, Position, Vowel).

missing_bound_preposition(Word, Position, Vowel) :-
    bound_preposition_candidate(Word, Position, Vowel),
    prefix_analysis_id(Word, Analysis),
    not analysis_bound_preposition(Word, Analysis, Position, Vowel).

confirmed_bound_preposition(Word, Position, Vowel) :-
    bound_preposition_candidate(Word, Position, Vowel),
    not missing_bound_preposition(Word, Position, Vowel).

recover_bound_preposition_vowel(Word, Position, Vowel) :-
    confirmed_bound_preposition(Word, Position, Vowel),
    no_vowel(Word, Position),
    no_tanwin(Word, Position),
    no_shadda(Word, Position),
    no_dead_mother(Word, Position),
    no_silent_letter(Word, Position).
